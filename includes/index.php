<?php
if (!defined('ABSPATH')) {
	exit;
}

// Include all files in this package's includes folder.
$profeedwp_includes_dir = __DIR__;
$profeedwp_include_files = glob($profeedwp_includes_dir . '/*.php');
foreach ($profeedwp_include_files as $profeedwp_include_file) {
	if ($profeedwp_include_file !== $profeedwp_includes_dir . '/index.php') {
		include_once $profeedwp_include_file;
	}
}
