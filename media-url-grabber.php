<?php

/**
 * Plugin Name:  Media URL Grabber
 * Plugin URI:   https://adwants.in
 * Description:  Select media files in the Media Library and instantly grab, preview, and copy their URLs.
 * Version:      1.0.0
 * Author:       Adwants
 * Text Domain:  media-url-grabber
 */

defined('ABSPATH') || exit;

define('MUG_VERSION', '1.0.0');
define('MUG_URL',     plugin_dir_url(__FILE__));
define('MUG_PATH',    plugin_dir_path(__FILE__));

/**
 * Enqueue admin assets — only on the Media Library page.
 */
add_action('admin_enqueue_scripts', function ($hook) {
    // upload.php  = Media Library grid/list
    // post.php / post-new.php could include the media modal — we want both
    if (! in_array($hook, ['upload.php', 'post.php', 'post-new.php'], true)) {
        return;
    }

    wp_enqueue_style(
        'mug-admin',
        MUG_URL . 'assets/admin.css?v=' . date('YmdHis'),
        [],
        MUG_VERSION
    );

    wp_enqueue_script(
        'mug-admin',
        MUG_URL . 'assets/admin.js?v=' . date('YmdHis'),
        ['jquery', 'media-views'],
        MUG_VERSION,
        true
    );

    wp_localize_script('mug-admin', 'MUG_CONFIG', [
        'nonce' => wp_create_nonce('mug_nonce'),
    ]);
});
