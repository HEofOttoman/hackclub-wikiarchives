<?php
/**
 * @license GPL-2.0-or-later
 *
 * @file
 */

namespace MediaWiki\Extension\Hackatime;

use MediaWiki\Hook\BeforePageDisplayHook;
use MediaWiki\Preferences\Hook\GetPreferencesHook;
use MediaWiki\Html\Html;

class Hooks implements BeforePageDisplayHook, GetPreferencesHook {
//https://www.mediawiki.org/wiki/Manual:Hooks/BeforePageDisplay
	/** @inheritDoc */
	public function onBeforePageDisplay( $out, $skin ): void {
		$action = $out->getRequest()->getVal( 'action', 'view' );
		// $config = $out->getConfig();
		// if ( $this->getContext()->getActionName() === 'edit') {
		// if ( $action === 'edit') {
		if ( in_array( $action, [ 'edit', 'submit'], true ) ) {
			$out->addModules( ['ext.hackatime'] );

			$out->addHTML( Html::element(
				'p',
				[ /*'class' => 'hackatime-counter',*/ 'id' => 'hackatime-display', ],
				'Hackatime time thing counter: 0h 0m'
			) );
		}
		// if ( $config->get( 'BoilerPlateVandalizeEachPage' ) ) {
		// 	$out->addModules( 'oojs-ui-core' );
		// 	$out->addHTML( Html::element( 'p', [], 'BoilerPlate was here' ) );
		// }
	}

// }

// class Hooks implements GetPreferencesHook {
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
