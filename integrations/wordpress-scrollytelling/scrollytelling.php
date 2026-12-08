<?php
/**
 * Plugin Name: Scrollytelling / ScrollCraft Embeds
 * Description: Official WordPress integration supporting the /scrollytelling Gutenberg block, oEmbed auto-discovery, [scrollytelling] shortcode, Settings -> Scrollytelling defaults, and API-key story picker.
 * Version: 1.0.0
 * Requires at least: 6.6
 * Requires PHP: 7.4
 */

if (!defined('ABSPATH')) {
    exit;
}

class ScrollCraft_WP_Plugin {
    const OPTION_KEY = 'scrollytelling_settings';

    public static function init() {
        add_action('init', [__CLASS__, 'register_shortcode_and_oembed']);
        add_action('init', [__CLASS__, 'register_block']);
        add_action('admin_menu', [__CLASS__, 'register_settings_page']);
        add_action('admin_init', [__CLASS__, 'register_settings']);
    }

    public static function get_defaults() {
        $opts = get_option(self::OPTION_KEY, []);
        return [
            'api_base'       => isset($opts['api_base']) ? esc_url_raw($opts['api_base']) : 'https://scrollcraft.app',
            'api_key'        => isset($opts['api_key']) ? sanitize_text_field($opts['api_key']) : '',
            'default_mode'   => isset($opts['default_mode']) && in_array($opts['default_mode'], ['inline', 'card'], true) ? $opts['default_mode'] : 'inline',
            'default_height' => isset($opts['default_height']) ? max(200, min(4000, intval($opts['default_height']))) : 720,
        ];
    }

    public static function register_shortcode_and_oembed() {
        add_shortcode('scrollytelling', [__CLASS__, 'render_shortcode']);
        $defaults = self::get_defaults();
        wp_oembed_add_provider(
            '#^https?://([^/]+\.)?scrollytelling\.ai/.*#i',
            trailingslashit($defaults['api_base']) . 'oembed',
            true
        );
    }

    public static function register_block() {
        if (!function_exists('register_block_type')) {
            return;
        }
        register_block_type('scrollytelling/story', [
            'attributes' => [
                'url'       => ['type' => 'string', 'default' => ''],
                'mode'      => ['type' => 'string', 'default' => 'inline'],
                'height'    => ['type' => 'number', 'default' => 720],
                'title'     => ['type' => 'string', 'default' => 'Interactive Story'],
                'thumbnail' => ['type' => 'string', 'default' => ''],
            ],
            'render_callback' => [__CLASS__, 'render_shortcode'],
        ]);
    }

    public static function is_verified_story_url($url) {
        $host = wp_parse_url($url, PHP_URL_HOST);
        if (!$host) return false;
        return (bool) preg_match('/(^|\.)(scrollytelling\.ai|scrollcraft\.app|localhost)$/i', $host);
    }

    public static function render_shortcode($atts) {
        $defaults = self::get_defaults();
        $a = shortcode_atts([
            'url'       => '',
            'mode'      => $defaults['default_mode'],
            'height'    => $defaults['default_height'],
            'title'     => 'Interactive Scroll Story',
            'thumbnail' => '',
        ], $atts, 'scrollytelling');

        $url = esc_url_raw($a['url']);
        if (empty($url)) {
            return '<p><em>[scrollytelling] missing required url attribute.</em></p>';
        }

        $mode = in_array($a['mode'], ['inline', 'card'], true) ? $a['mode'] : 'inline';
        $height = max(200, min(4000, intval($a['height'])));
        $title = esc_html($a['title']);

        // Only inline-embed verified story URLs; otherwise render safe link card
        if (!self::is_verified_story_url($url) || $mode === 'card') {
            $thumb = $a['thumbnail'] ? '<img src="' . esc_url($a['thumbnail']) . '" alt="' . esc_attr($title) . '" style="width:100%;max-height:360px;object-fit:cover;border-radius:10px;margin-bottom:12px;" />' : '';
            return '<div class="scrollytelling-card" style="border:1px solid #cbd5e1;border-radius:14px;padding:18px;max-width:760px;">'
                . $thumb
                . '<div style="font-weight:700;font-size:1.15rem;margin-bottom:8px;">' . $title . '</div>'
                . '<a href="' . esc_url($url) . '" target="_blank" rel="noopener" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#6366f1;color:#fff;text-decoration:none;font-weight:600;">View story</a>'
                . '</div>';
        }

        return '<iframe src="' . esc_url($url) . '" title="' . esc_attr($title) . '" style="width:100%;height:' . $height . 'px;border:0;border-radius:12px;" loading="lazy" allowfullscreen></iframe>';
    }

    public static function register_settings_page() {
        add_options_page(
            'Scrollytelling Settings',
            'Scrollytelling',
            'manage_options',
            'scrollytelling-settings',
            [__CLASS__, 'render_settings_page']
        );
    }

    public static function register_settings() {
        register_setting(self::OPTION_KEY, self::OPTION_KEY);
    }

    public static function render_settings_page() {
        $d = self::get_defaults();
        echo '<div class="wrap"><h1>Scrollytelling Settings</h1><form method="post" action="options.php">';
        settings_fields(self::OPTION_KEY);
        echo '<table class="form-table"><tr><th>Default Mode</th><td><select name="' . self::OPTION_KEY . '[default_mode]">';
        echo '<option value="inline" ' . selected($d['default_mode'], 'inline', false) . '>inline</option>';
        echo '<option value="card" ' . selected($d['default_mode'], 'card', false) . '>card</option>';
        echo '</select></td></tr>';
        echo '<tr><th>Default Height (200-4000)</th><td><input type="number" min="200" max="4000" name="' . self::OPTION_KEY . '[default_height]" value="' . esc_attr($d['default_height']) . '"/></td></tr>';
        echo '<tr><th>API Key (stl_...)</th><td><input type="password" name="' . self::OPTION_KEY . '[api_key]" value="' . esc_attr($d['api_key']) . '" class="regular-text"/></td></tr>';
        echo '</table>';
        submit_button();
        echo '</form></div>';
    }
}

ScrollCraft_WP_Plugin::init();
