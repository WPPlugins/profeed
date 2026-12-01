<?php
// This file is generated. Do not modify it manually.
return array(
	'profeedwp' => array(
		'$schema' => 'https://schemas.wp.org/trunk/block.json',
		'apiVersion' => 3,
		'name' => 'profeedwp/profeedwp',
		'title' => 'ProFeed',
		'category' => 'widgets',
		'icon' => 'rss',
		'description' => 'Display posts from LinkedIn Company and Showcase Pages in a customizable feed.',
		'keywords' => array(
			'linkedin',
			'feed',
			'social',
			'posts',
			'company',
			'showcase'
		),
		'version' => '1.7.0',
		'textdomain' => 'profeed',
		'attributes' => array(
			'companyUrl' => array(
				'type' => 'string',
				'default' => ''
			),
			'postsToShow' => array(
				'type' => 'number',
				'default' => 5
			),
			'showImages' => array(
				'type' => 'boolean',
				'default' => true
			),
			'showDate' => array(
				'type' => 'boolean',
				'default' => true
			),
			'showText' => array(
				'type' => 'boolean',
				'default' => true
			),
			'showLinkedInLogo' => array(
				'type' => 'boolean'
			),
			'showOnlyWithImages' => array(
				'type' => 'boolean',
				'default' => false
			),
			'textTruncationType' => array(
				'type' => 'string',
				'default' => 'words'
			),
			'textTruncationLimit' => array(
				'type' => 'number',
				'default' => 15
			),
			'textTruncationLimitNoImage' => array(
				'type' => 'number',
				'default' => 40
			),
			'layout' => array(
				'type' => 'string',
				'default' => 'grid'
			),
			'compactCards' => array(
				'type' => 'boolean',
				'default' => true
			),
			'columnsMode' => array(
				'type' => 'string',
				'default' => 'responsive',
				'enum' => array(
					'responsive',
					'manual'
				)
			),
			'columns' => array(
				'type' => 'number',
				'default' => 3
			),
			'columnsSm' => array(
				'type' => 'number',
				'default' => 1
			),
			'columnsLg' => array(
				'type' => 'number',
				'default' => 3
			),
			'refreshInterval' => array(
				'type' => 'number',
				'default' => 3600
			),
			'theme' => array(
				'type' => 'string',
				'default' => 'social'
			),
			'customCardBackgroundColor' => array(
				'type' => 'string'
			),
			'customCardBackgroundGradient' => array(
				'type' => 'string'
			),
			'customTextColor' => array(
				'type' => 'string'
			),
			'customHoverBackgroundColor' => array(
				'type' => 'string'
			),
			'customHoverTextColor' => array(
				'type' => 'string'
			),
			'customBorderRadius' => array(
				'type' => 'number'
			),
			'customBorderWidth' => array(
				'type' => 'number'
			),
			'imageAspectRatio' => array(
				'type' => 'string',
				'default' => '5/4'
			),
			'gridGap' => array(
				'type' => 'number',
				'default' => 20
			),
			'carouselShowScrollbar' => array(
				'type' => 'boolean',
				'default' => false
			),
			'carouselNavigation' => array(
				'type' => 'string',
				'default' => 'dots',
				'enum' => array(
					'dots',
					'arrows',
					'none'
				)
			),
			'carouselDraggable' => array(
				'type' => 'boolean',
				'default' => true
			),
			'carouselHideOverflow' => array(
				'type' => 'boolean',
				'default' => true
			),
			'showLikeCount' => array(
				'type' => 'boolean',
				'default' => false
			),
			'showCommentCount' => array(
				'type' => 'boolean',
				'default' => false
			),
			'listMediaLeft' => array(
				'type' => 'boolean',
				'default' => false
			),
			'listMediaLeftCover' => array(
				'type' => 'boolean',
				'default' => false
			),
			'customFontSize' => array(
				'type' => array(
					'number',
					'string'
				)
			),
			'fontSizeSlug' => array(
				'type' => 'string'
			)
		),
		'supports' => array(
			'html' => false,
			'align' => array(
				'wide',
				'full'
			),
			'spacing' => array(
				'margin' => true,
				'padding' => true
			)
		),
		'editorScript' => 'file:./index.js',
		'editorStyle' => 'file:./index.css',
		'style' => 'file:./style-index.css',
		'viewScript' => 'file:./view.js'
	)
);
