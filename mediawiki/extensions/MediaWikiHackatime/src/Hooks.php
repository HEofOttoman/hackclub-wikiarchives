<?php
/**
 * @license GPL-2.0-or-later
 *
 * @file
 */

namespace MediaWiki\Extension\Hackatime;

use MediaWiki\Hook\BeforePageDisplayHook;
use MediaWiki\Html\Html;

class Hooks implements BeforePageDisplayHook {
//https://www.mediawiki.org/wiki/Manual:Hooks/BeforePageDisplay
	/** @inheritDoc */
	public function onBeforePageDisplay( $out, $skin ): void {
		$action = $out->getRequest()->getVal( 'action', 'view' );
		// $config = $out->getConfig();
		// if ( $config->get( 'BoilerPlateVandalizeEachPage' ) ) {
		// 	$out->addModules( 'oojs-ui-core' );
		// 	$out->addHTML( Html::element( 'p', [], 'BoilerPlate was here' ) );
		// }
		$out->addModules( ['ext.hackatime'] );
	}

}

class Hooks implements GetPreferencesHook {
	// I will refer to https://www.mediawiki.org/wiki/Manual:Hooks/GetPreferences	
	
	public function onGetPreferences( $user, &$preferences ): void {
		$extension_section = 'hackatime'; // must be lowercase
		
		$preferences_key = 'hackatime-apikey';
		$preferences[$preferences_key] = [
			'type' => 'text',
			// 'type' => 'password', // if I ever want to mask it
			'label-message' => 'hackatime-apikey-label',
			'section' => $extension_section
		];

		$preferences_key = 'hackatime-showstatsonprofile';
		$preferences[$preferences_key] = [
			'type' => 'toggle',
			'label-message' => 'hackatime-showstatsonprofile-label',
			'section' => $extension_section
		];

		// $config = $out->getConfig();
		// if ( $config->get( )) {
			
		// }

	}
}