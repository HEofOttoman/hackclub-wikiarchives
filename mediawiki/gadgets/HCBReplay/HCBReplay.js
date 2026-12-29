/**
 * HCBReplay.js — MediaWiki gadget port of https://hcbsearch.shymike.dev/charts/replay
 * "HCB replay: HCB's organizations and the people spending at them, day by day."
 *
 * This is an independent re-implementation (NOT the original Svelte code): it reads the
 * same JSON schema the original page fetches from /api/replay and draws it on a <canvas>.
 * The layout (cluster packing) and effects are simplified relative to the original.
 *
 * Install as MediaWiki:Gadget-HCBReplay.js (see README.md). Written in plain ES5 so that
 * ResourceLoader's minifier accepts it on any MediaWiki version.
 *
 * Wikitext usage:
 *   <div class="hcb-replay" data-src="MediaWiki:HCBReplay-data.json" data-height="560"></div>
 * data-src may be: a wiki page title (fetched with action=raw), or an absolute/relative URL.
 * Optional: data-speed (days per second, default 30), data-autoplay ("0" to disable).
 */
( function () {
	'use strict';

	var CAT_LABEL = {
		hack_club_hq: 'Hack Club HQ', nonprofit: 'Nonprofits', robotics_team: 'Robotics teams',
		hackathon: 'Hackathons', satellite_event: 'Satellite events', hack_club: 'Hack Clubs', climate: 'Climate'
	};
	var CAT_COLOR = {
		hack_club_hq: '#14b8a6', nonprofit: '#3b82f6', robotics_team: '#f97316', hackathon: '#eab308',
		satellite_event: '#a78bfa', hack_club: '#ec4899', climate: '#22c55e'
	};
	var SPEEDS = [ 8, 30, 90, 240 ];
	var BG = '#141418';

	function fmt( n ) { return String( n ).replace( /\B(?=(\d{3})+(?!\d))/g, ',' ); }

	function dayToDate( start, d ) {
		var p = start.split( '-' );
		var t = new Date( Date.UTC( +p[ 0 ], +p[ 1 ] - 1, +p[ 2 ] + Math.floor( d ) ) );
		var months = [ 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
			'September', 'October', 'November', 'December' ];
		return months[ t.getUTCMonth() ] + ' ' + t.getUTCDate() + ', ' + t.getUTCFullYear();
	}

	// deterministic PRNG so the layout is stable between page views
	function rng( seed ) {
		var s = seed >>> 0;
		return function () {
			s = ( s + 0x6D2B79F5 ) >>> 0;
			var t = s;
			t = Math.imul( t ^ ( t >>> 15 ), t | 1 );
			t ^= t + Math.imul( t ^ ( t >>> 7 ), t | 61 );
			return ( ( t ^ ( t >>> 14 ) ) >>> 0 ) / 4294967296;
		};
	}

	/** Greedy spiral circle packing of items {r}; sets x,y (relative to centre 0,0). */
	function pack( items, pad, startR ) {
		items.sort( function ( a, b ) { return b.r - a.r; } );
		var placed = [];
		items.forEach( function ( it, i ) {
			if ( i === 0 && !startR ) { it.x = 0; it.y = 0; placed.push( it ); return; }
			var a = 0, rad = startR || 0, ok = false, guard = 0;
			while ( !ok && guard++ < 6000 ) {
				var x = Math.cos( a ) * rad, y = Math.sin( a ) * rad;
				ok = true;
				for ( var k = 0; k < placed.length; k++ ) {
					var dx = x - placed[ k ].x, dy = y - placed[ k ].y, m = it.r + placed[ k ].r + pad;
					if ( dx * dx + dy * dy < m * m ) { ok = false; break; }
				}
				if ( ok ) { it.x = x; it.y = y; } else { a += 0.5; rad += 0.35; }
			}
			placed.push( it );
		} );
	}

	function buildLayout( data ) {
		var O = data.orgs, n = O.name.length, cats = data.categories;
		var rand = rng( 1818 );
		var countries = data.countries;
		// category -> country group -> org indices
		var catGroups = cats.map( function () { return {}; } );
		for ( var i = 0; i < n; i++ ) {
			var g = catGroups[ O.category[ i ] ], c = O.country[ i ];
			( g[ c ] = g[ c ] || [] ).push( i );
		}
		var X = new Float32Array( n ), Y = new Float32Array( n );
		var catNodes = [], groupNodes = [];
		catGroups.forEach( function ( groups, ci ) {
			var gl = [];
			Object.keys( groups ).forEach( function ( key ) {
				var members = groups[ key ];
				members.sort( function ( a, b ) { return O.born[ a ] - O.born[ b ]; } );
				var cc = countries[ key ];
				var label = cc === null || cc === undefined ? 'Other' : String( cc ).replace( /^@/, '' );
				gl.push( { members: members, r: 4.4 * Math.sqrt( members.length ) + 5, label: label, special: /^@/.test( cc || '' ), cat: ci } );
			} );
			pack( gl, 5, 0 );
			var R = 0;
			gl.forEach( function ( g ) { R = Math.max( R, Math.sqrt( g.x * g.x + g.y * g.y ) + g.r ); } );
			catNodes.push( { ci: ci, r: R + 10, groups: gl, count: n && gl.reduce( function ( s, g ) { return s + g.members.length; }, 0 ) } );
		} );
		var live = catNodes.filter( function ( c ) { return c.count > 0; } );
		var big = 0; live.forEach( function ( c ) { big = Math.max( big, c.r ); } );
		pack( live, 30, big * 0.95 );
		var maxR = 40;
		live.forEach( function ( c ) {
			c.groups.forEach( function ( g ) {
				var gx = c.x + g.x, gy = c.y + g.y;
				g.cx = gx; g.cy = gy;
				g.members.forEach( function ( oi, k ) {
					var rr = 4.4 * Math.sqrt( k + 0.5 ), th = k * 2.399963 + rand() * 0.2;
					X[ oi ] = gx + Math.cos( th ) * rr;
					Y[ oi ] = gy + Math.sin( th ) * rr;
				} );
				groupNodes.push( g );
			} );
			maxR = Math.max( maxR, Math.sqrt( c.x * c.x + c.y * c.y ) + c.r );
		} );
		return { X: X, Y: Y, cats: live, groups: groupNodes, maxR: maxR };
	}

	function loadData( src ) {
		var url = src;
		if ( !/^(https?:)?\/\//.test( src ) && src.charAt( 0 ) !== '/' ) {
			// a wiki page title
			// url = mw.util.getUrl( src, { action: 'raw', ctype: 'application/json' } );
			// In the local testing version, this is to be disabled
		}
		return fetch( url, { credentials: 'same-origin' } ).then( function ( r ) {
			if ( !r.ok ) { throw new Error( 'HTTP ' + r.status + ' for ' + url ); }
			return r.json();
		} );
	}

	function Replay( mount, data, opts ) {
		var self = this;
		this.mount = mount; this.data = data; this.opts = opts || {};
		var O = data.orgs, E = data.events, T = data.transfers;
		this.nOrgs = O.name.length;
		this.lay = buildLayout( data );
		this.lastDay = 0;

		// cumulative (delta-encoded) day columns -> absolute, plus per-day offsets
		var i, d = 0;
		this.evDay = new Int32Array( E.dd.length );
		for ( i = 0; i < E.dd.length; i++ ) { d += E.dd[ i ]; this.evDay[ i ] = d; }
		this.lastDay = Math.max( this.lastDay, d );
		d = 0;
		this.trDay = new Int32Array( T.dd.length );
		for ( i = 0; i < T.dd.length; i++ ) { d += T.dd[ i ]; this.trDay[ i ] = d; }
		this.lastDay = Math.max( this.lastDay, d );
		for ( i = 0; i < this.nOrgs; i++ ) { this.lastDay = Math.max( this.lastDay, O.born[ i ] ); }
		var D = this.lastDay + 2;
		this.evStart = new Int32Array( D + 1 ); this.trStart = new Int32Array( D + 1 );
		var k = 0, j = 0;
		for ( var day = 0; day <= D; day++ ) {
			while ( k < this.evDay.length && this.evDay[ k ] < day ) { k++; }
			while ( j < this.trDay.length && this.trDay[ j ] < day ) { j++; }
			this.evStart[ day ] = k; this.trStart[ day ] = j;
		}
		// cumulative org / people counts per day
		this.orgsByDay = new Int32Array( D + 1 ); this.peopleByDay = new Int32Array( D + 1 );
		var bornCount = new Int32Array( D + 1 ), newP = new Int32Array( D + 1 ), seen = {};
		for ( i = 0; i < this.nOrgs; i++ ) { bornCount[ O.born[ i ] ]++; }
		for ( i = 0; i < this.evDay.length; i++ ) {
			var p = E.p[ i ];
			if ( !seen[ p ] ) { seen[ p ] = 1; newP[ this.evDay[ i ] ]++; }
		}
		var so = 0, sp = 0;
		for ( day = 0; day <= D; day++ ) {
			so += bornCount[ day ]; sp += newP[ day ];
			this.orgsByDay[ day ] = so; this.peopleByDay[ day ] = sp;
		}
		// orgs sorted by birth day -> visible set is a prefix
		this.byBorn = [];
		for ( i = 0; i < this.nOrgs; i++ ) { this.byBorn.push( i ); }
		this.byBorn.sort( function ( a, b ) { return O.born[ a ] - O.born[ b ]; } );

		this.day = 0; this.playing = false; this.speedIdx = +( this.opts.speed ) ? 1 : 1;
		this.speed = +( this.opts.speed ) || SPEEDS[ this.speedIdx ];
		this.sparks = []; this.moves = []; this.glow = new Float32Array( this.nOrgs );
		this.people = {}; this.recent = [];
		this.view = { x: 0, y: 0, s: 1 }; this.firstView = true;
		this.processed = -1; this.maxSparks = 700;
		this.activeNews = [];

		this.buildDom();
		this.setDay( 0, true );
		if ( this.opts.autoplay !== false ) { this.play(); }
		this.raf = null;
		this.tick = function ( now ) {
			self.raf = window.requestAnimationFrame( self.tick );
			var dt = Math.min( 0.1, ( now - ( self.lastT || now ) ) / 1000 );
			self.lastT = now;
			self.frame( dt );
		};
		this.raf = window.requestAnimationFrame( this.tick );
	}

	Replay.prototype.buildDom = function () {
		var self = this, m = this.mount;
		m.innerHTML = '';
		m.className += ' hcbr-root';
		var h = this.opts.height || 560;
		var stage = document.createElement( 'div' );
		stage.className = 'hcbr-stage'; stage.style.height = h + 'px';
		var cv = document.createElement( 'canvas' );
		cv.setAttribute( 'role', 'img' );
		cv.setAttribute( 'aria-label', 'Replay of HCB organizations and the people spending at them' );
		stage.appendChild( cv );
		var hud = document.createElement( 'div' ); hud.className = 'hcbr-hud';
		hud.innerHTML = '<strong class="hcbr-date"></strong><span class="hcbr-counts"></span>';
		var news = document.createElement( 'ol' ); news.className = 'hcbr-news';
		stage.appendChild( hud ); stage.appendChild( news );
		var ctl = document.createElement( 'div' ); ctl.className = 'hcbr-controls';
		var btn = document.createElement( 'button' ); btn.type = 'button'; btn.className = 'hcbr-btn hcbr-play';
		btn.textContent = '\u25B6';
		var range = document.createElement( 'input' ); range.type = 'range'; range.className = 'hcbr-range';
		range.min = 0; range.max = this.lastDay; range.value = 0;
		var sp = document.createElement( 'span' ); sp.className = 'hcbr-speeds';
		SPEEDS.forEach( function ( v, i ) {
			var b = document.createElement( 'button' ); b.type = 'button'; b.className = 'hcbr-btn hcbr-sp';
			b.textContent = ( i + 1 ) + '\u00D7'; b.title = v + ' days per second';
			b.addEventListener( 'click', function () { self.speed = v; self.updateSpeedUi(); } );
			sp.appendChild( b );
		} );
		var fs = document.createElement( 'button' ); fs.type = 'button'; fs.className = 'hcbr-btn'; fs.textContent = 'Full screen';
		fs.addEventListener( 'click', function () {
			if ( document.fullscreenElement ) { document.exitFullscreen(); } else if ( stage.parentNode.requestFullscreen ) { stage.parentNode.requestFullscreen(); }
		} );
		ctl.appendChild( btn ); ctl.appendChild( range ); ctl.appendChild( sp ); ctl.appendChild( fs );
		m.appendChild( stage ); m.appendChild( ctl );
		this.stage = stage; this.cv = cv; this.ctx = cv.getContext( '2d' );
		this.elDate = hud.querySelector( '.hcbr-date' ); this.elCounts = hud.querySelector( '.hcbr-counts' );
		this.elNews = news; this.btn = btn; this.range = range; this.spWrap = sp;
		btn.addEventListener( 'click', function () { if ( self.playing ) { self.pause(); } else { if ( self.day >= self.lastDay ) { self.setDay( 0, true ); } self.play(); } } );
		range.addEventListener( 'input', function () { self.setDay( +range.value, true ); } );
		// marks for news / moments
		var marks = ( this.data.news || [] ).concat( this.data.moments || [] );
		this.marks = marks;
		this.updateSpeedUi();
		this.resize();
		window.addEventListener( 'resize', function () { self.resize(); } );
		document.addEventListener( 'fullscreenchange', function () { setTimeout( function () { self.resize(); }, 50 ); } );
	};

	Replay.prototype.updateSpeedUi = function () {
		var self = this;
		Array.prototype.forEach.call( this.spWrap.children, function ( b, i ) {
			b.setAttribute( 'aria-pressed', SPEEDS[ i ] === self.speed ? 'true' : 'false' );
		} );
	};
	Replay.prototype.play = function () { this.playing = true; this.btn.textContent = '\u275A\u275A'; this.btn.setAttribute( 'aria-label', 'Pause' ); };
	Replay.prototype.pause = function () { this.playing = false; this.btn.textContent = '\u25B6'; this.btn.setAttribute( 'aria-label', 'Play' ); };

	Replay.prototype.resize = function () {
		var w = this.stage.clientWidth, h = this.stage.clientHeight;
		var dpr = Math.min( 2, window.devicePixelRatio || 1 );
		this.W = w; this.H = h;
		this.cv.width = Math.round( w * dpr ); this.cv.height = Math.round( h * dpr );
		this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
		this.dpr = dpr; this.firstView = true;
	};

	/** Jump to a day. quiet=true resets transient effects (used when scrubbing). */
	Replay.prototype.setDay = function ( d, quiet ) {
		d = Math.max( 0, Math.min( this.lastDay, d ) );
		this.day = d; this.processed = Math.floor( d );
		if ( quiet ) { this.sparks = []; this.moves = []; this.glow = new Float32Array( this.nOrgs ); this.people = {}; this.recent = []; }
		this.range.value = Math.floor( d );
		this.updateHud();
	};

	Replay.prototype.visibleCount = function () { return this.orgsByDay[ Math.min( this.orgsByDay.length - 1, Math.floor( this.day ) ) ]; };

	Replay.prototype.updateHud = function () {
		var di = Math.floor( this.day );
		this.elDate.textContent = dayToDate( this.data.start, di );
		this.elCounts.textContent = fmt( this.orgsByDay[ di ] ) + ' organizations \u00B7 ' + fmt( this.peopleByDay[ di ] ) + ' people spending';
		// news: items whose day is within the last 9 days
		var items = [];
		( this.data.news || [] ).concat( this.data.moments || [] ).forEach( function ( x ) {
			var age = di - x.d;
			if ( age >= 0 && age < 9 ) { items.push( { text: x.text, age: age } ); }
		} );
		var sig = items.map( function ( x ) { return x.text; } ).join( '|' );
		if ( sig !== this.newsSig ) {
			this.newsSig = sig; this.elNews.innerHTML = '';
			items.forEach( function ( x ) { var li = document.createElement( 'li' ); li.textContent = x.text; this.elNews.appendChild( li ); }, this );
		}
		this.activeNews = items;
	};

	Replay.prototype.spawnDay = function ( day ) {
		var E = this.data.events, T = this.data.transfers, a, b, i;
		var s = this.evStart[ day ], e = this.evStart[ day + 1 ];
		var stride = Math.max( 1, Math.ceil( ( e - s ) / 40 ) );
		for ( i = s; i < e; i += stride ) {
			var o = E.o[ i ], p = E.p[ i ];
			if ( this.sparks.length < this.maxSparks ) {
				var st = this.people[ p ];
				if ( !st ) {
					var ang = Math.random() * 6.283, rr = 40 + Math.random() * 40;
					st = this.people[ p ] = { x: this.lay.X[ o ] + Math.cos( ang ) * rr, y: this.lay.Y[ o ] + Math.sin( ang ) * rr, alpha: 0 };
				}
				this.sparks.push( { p: p, o: o, t: 0, x0: st.x, y0: st.y } );
			}
			this.glow[ o ] = 1;
		}
		s = this.trStart[ day ]; e = this.trStart[ day + 1 ];
		stride = Math.max( 1, Math.ceil( ( e - s ) / 25 ) );
		for ( i = s; i < e; i += stride ) {
			a = T.a[ i ]; b = T.b[ i ];
			if ( this.moves.length < 300 ) { this.moves.push( { a: a, b: b, t: 0, size: 1.5 + Math.min( 3, Math.log( 1 + T.c[ i ] / 1000 ) / 3 ) } ); }
			this.glow[ b ] = 1;
		}
	};

	Replay.prototype.frame = function ( dt ) {
		var i, speed = this.speed;
		if ( this.playing ) {
			var prev = Math.floor( this.day );
			this.day = Math.min( this.lastDay, this.day + dt * speed );
			var now = Math.floor( this.day );
			// don't spawn more than ~8 days of events per frame, skip the rest
			for ( var dd = Math.max( prev + 1, now - 8 ); dd <= now; dd++ ) { this.spawnDay( dd ); }
			if ( now !== prev ) { this.range.value = now; this.updateHud(); }
			if ( this.day >= this.lastDay ) { this.pause(); }
		}
		this.step( dt );
		this.draw();
	};

	/** advance the transient animation state (also callable on its own for tests) */
	Replay.prototype.step = function ( dt ) {
		var i, sp = this.sparks, mv = this.moves, tScale = 1;
		var live = [];
		for ( i = 0; i < sp.length; i++ ) {
			var s = sp[ i ]; s.t += dt / 0.9;
			var st = this.people[ s.p ], tx = this.lay.X[ s.o ], ty = this.lay.Y[ s.o ];
			var e = s.t < 1 ? s.t * s.t * ( 3 - 2 * s.t ) : 1;
			if ( st ) { st.x = s.x0 + ( tx - s.x0 ) * e; st.y = s.y0 + ( ty - s.y0 ) * e; st.alpha = s.t < 1 ? Math.min( 1, s.t * 4 ) : Math.max( 0, 1 - ( s.t - 1 ) * 1.2 ); }
			if ( s.t < 1.85 ) { live.push( s ); }
		}
		this.sparks = live;
		var lm = [];
		for ( i = 0; i < mv.length; i++ ) { mv[ i ].t += dt / 1.3; if ( mv[ i ].t < 1 ) { lm.push( mv[ i ] ); } }
		this.moves = lm;
		for ( i = 0; i < this.nOrgs; i++ ) { if ( this.glow[ i ] > 0 ) { this.glow[ i ] = Math.max( 0, this.glow[ i ] - dt * 1.6 ); } }
	};

	Replay.prototype.targetView = function () {
		// bounding box of visible orgs (cached per visible count)
		var n = this.visibleCount();
		if ( this.bbN !== n ) {
			var minx = 0, maxx = 0, miny = 0, maxy = 0, o, k;
			minx = miny = 1e9; maxx = maxy = -1e9;
			for ( k = 0; k < n; k++ ) {
				o = this.byBorn[ k ];
				var x = this.lay.X[ o ], y = this.lay.Y[ o ];
				if ( x < minx ) { minx = x; } if ( x > maxx ) { maxx = x; }
				if ( y < miny ) { miny = y; } if ( y > maxy ) { maxy = y; }
			}
			if ( n === 0 ) { minx = miny = -10; maxx = maxy = 10; }
			this.bb = [ minx, miny, maxx, maxy ]; this.bbN = n;
		}
		var b = this.bb, pad = 60;
		var s = Math.min( 3, ( this.W - 2 * pad ) / Math.max( 40, b[ 2 ] - b[ 0 ] ), ( this.H - 2 * pad ) / Math.max( 40, b[ 3 ] - b[ 1 ] ) );
		return { x: ( b[ 0 ] + b[ 2 ] ) / 2, y: ( b[ 1 ] + b[ 3 ] ) / 2, s: s };
	};

	Replay.prototype.draw = function () {
		var c = this.ctx, W = this.W, H = this.H, lay = this.lay, i, k;
		var tv = this.targetView(), v = this.view;
		if ( this.firstView ) { v.x = tv.x; v.y = tv.y; v.s = tv.s; this.firstView = false; } else {
			v.x += ( tv.x - v.x ) * 0.06; v.y += ( tv.y - v.y ) * 0.06; v.s += ( tv.s - v.s ) * 0.06;
		}
		var S = v.s, dpr = this.dpr;
		function px( x ) { return ( x - v.x ) * S + W / 2; }
		function py( y ) { return ( y - v.y ) * S + H / 2; }
		c.setTransform( dpr, 0, 0, dpr, 0, 0 );
		c.fillStyle = BG; c.fillRect( 0, 0, W, H );
		var n = this.visibleCount(), O = this.data.orgs, cats = this.data.categories;
		var di = Math.floor( this.day );
		// hub spokes (root -> category -> country group), only for groups with a visible member
		var vis = new Uint8Array( this.nOrgs );
		for ( k = 0; k < n; k++ ) { vis[ this.byBorn[ k ] ] = 1; }
		c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,0.13)'; c.beginPath();
		lay.cats.forEach( function ( cn ) {
			var any = false;
			cn.groups.forEach( function ( g ) {
				if ( vis[ g.members[ 0 ] ] ) { any = true; c.moveTo( px( cn.x ), py( cn.y ) ); c.lineTo( px( g.cx ), py( g.cy ) ); }
			} );
			cn.any = any;
			if ( any ) { c.moveTo( px( 0 ), py( 0 ) ); c.lineTo( px( cn.x ), py( cn.y ) ); }
		} );
		c.stroke();
		// org dots, batched per category colour
		var r = Math.max( 1.1, 1.7 * S );
		var byCat = {};
		for ( k = 0; k < n; k++ ) { i = this.byBorn[ k ]; ( byCat[ O.category[ i ] ] = byCat[ O.category[ i ] ] || [] ).push( i ); }
		Object.keys( byCat ).forEach( function ( ci ) {
			c.fillStyle = CAT_COLOR[ cats[ ci ] ] || '#999'; c.beginPath();
			byCat[ ci ].forEach( function ( o ) { var x = px( lay.X[ o ] ), y = py( lay.Y[ o ] ); c.rect( x - r, y - r, 2 * r, 2 * r ); } );
			c.fill();
		} );
		// glow on orgs that just saw activity
		c.fillStyle = '#fff';
		for ( k = Math.max( 0, n - 4000 ); k < n; k++ ) {
			i = this.byBorn[ k ];
			if ( this.glow[ i ] > 0.05 ) { c.globalAlpha = this.glow[ i ]; c.beginPath(); c.arc( px( lay.X[ i ] ), py( lay.Y[ i ] ), r + 2.5 * this.glow[ i ], 0, 6.283 ); c.fill(); }
		}
		c.globalAlpha = 1;
		// people -> org lines and dots
		var sp = this.sparks, people = this.people;
		c.lineWidth = 1;
		for ( k = 0; k < sp.length; k++ ) {
			var s = sp[ k ], st = people[ s.p ]; if ( !st ) { continue; }
			c.globalAlpha = Math.max( 0, 1 - s.t / 1.85 ) * 0.5 * st.alpha;
			c.strokeStyle = CAT_COLOR[ cats[ O.category[ s.o ] ] ] || '#fff';
			c.beginPath(); c.moveTo( px( st.x ), py( st.y ) ); c.lineTo( px( lay.X[ s.o ] ), py( lay.Y[ s.o ] ) ); c.stroke();
		}
		c.fillStyle = '#ece6f5';
		for ( k = 0; k < sp.length; k++ ) {
			var s2 = sp[ k ], st2 = people[ s2.p ]; if ( !st2 ) { continue; }
			c.globalAlpha = st2.alpha * 0.9; c.beginPath(); c.arc( px( st2.x ), py( st2.y ), 2.3, 0, 6.283 ); c.fill();
		}
		// transfers between orgs
		c.fillStyle = '#D7BAFF';
		for ( k = 0; k < this.moves.length; k++ ) {
			var m = this.moves[ k ], t = m.t * m.t * ( 3 - 2 * m.t );
			if ( !vis[ m.a ] || !vis[ m.b ] ) { continue; }
			var ax = lay.X[ m.a ], ay = lay.Y[ m.a ], bx = lay.X[ m.b ], by = lay.Y[ m.b ];
			c.globalAlpha = Math.sin( m.t * Math.PI );
			c.beginPath(); c.arc( px( ax + ( bx - ax ) * t ), py( ay + ( by - ay ) * t ), m.size, 0, 6.283 ); c.fill();
		}
		c.globalAlpha = 1;
		// labels
		c.textBaseline = 'middle'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = BG;
		function label( txt, x, y, font, col ) { c.font = font; c.strokeText( txt, x, y ); c.fillStyle = col; c.fillText( txt, x, y ); }
		if ( n > 0 ) { label( 'HCB', px( 0 ), py( 0 ) - 12, '700 13px system-ui, sans-serif', '#fff' ); }
		c.fillStyle = '#fff'; c.beginPath(); c.arc( px( 0 ), py( 0 ), 3.5, 0, 6.283 ); c.fill();
		lay.cats.forEach( function ( cn ) {
			if ( !cn.any ) { return; }
			var key = cats[ cn.ci ];
			c.fillStyle = CAT_COLOR[ key ] || '#999'; c.beginPath(); c.arc( px( cn.x ), py( cn.y ), 3.5, 0, 6.283 ); c.fill();
			label( CAT_LABEL[ key ] || key, px( cn.x ), py( cn.y ) - 13, '600 13px system-ui, sans-serif', '#fff' );
		} );
		// big country / programme clusters
		for ( k = 0; k < lay.groups.length; k++ ) {
			var g = lay.groups[ k ];
			if ( !vis[ g.members[ 0 ] ] || g.members.length < 40 || g.r * S < 22 ) { continue; }
			label( g.label, px( g.cx ), py( g.cy ), '600 11px system-ui, sans-serif', 'rgba(255,255,255,0.7)' );
		}
		// a few person names
		c.textAlign = 'left'; var shown = 0, P = this.data.people;
		for ( k = sp.length - 1; k >= 0 && shown < 5; k-- ) {
			var s3 = sp[ k ], st3 = people[ s3.p ];
			if ( !st3 || st3.alpha < 0.6 || !P.name[ s3.p ] ) { continue; }
			label( P.name[ s3.p ], px( st3.x ) + 7, py( st3.y ), '12px system-ui, sans-serif', '#ece6f5' ); shown++;
		}
		c.globalAlpha = 1;
	};

	Replay.prototype.destroy = function () { if ( this.raf ) { window.cancelAnimationFrame( this.raf ); } };

	function init( mount ) {
		if ( mount.getAttribute( 'data-hcbr-init' ) ) { return; }
		mount.setAttribute( 'data-hcbr-init', '1' );
		var src = mount.getAttribute( 'data-src' ) || 'MediaWiki:HCBReplay-data.json';
		mount.textContent = 'Loading the replay\u2026';
		mount.className += ' hcbr-loading';
		loadData( src ).then( function ( data ) {
			mount.className = mount.className.replace( ' hcbr-loading', '' );
			mount.hcbReplay = new Replay( mount, data, {
				height: +mount.getAttribute( 'data-height' ) || 560,
				speed: +mount.getAttribute( 'data-speed' ) || 0,
				autoplay: mount.getAttribute( 'data-autoplay' ) !== '0'
			} );
		} ).catch( function ( err ) {
			mount.textContent = 'The replay didn\u2019t load (' + err.message + ').';
			if ( window.console ) { console.error( 'HCBReplay', err ); }
		} );
	}

	function run( $root ) {
		var root = $root && $root[ 0 ] ? $root[ 0 ] : document;
		Array.prototype.forEach.call( root.querySelectorAll( '.hcb-replay, #hcb-replay' ), init );
	}

	window.HCBReplay = { Replay: Replay, init: init, buildLayout: buildLayout, loadData: loadData };
	if ( window.mw && mw.hook ) { mw.hook( 'wikipage.content' ).add( run ); } else { run(); }
}() );
