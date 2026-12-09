<?php
/**
 * شمارنده‌ی بازدید محصول — پشتیبان مرتب‌سازی «پربازدیدترین» در فروشگاه (۱۸ آذر ۱۴۰۵).
 *
 * ---------------------------------------------------------------------------
 * چرا در وردپرس
 *
 * سایت استاتیک است و خودش هیچ داده‌ی زنده‌ای ندارد؛ «پربازدید» باید از یک شمارنده‌ی واقعی بیاید، نه حدس
 * (قاعده‌ی ۲ CLAUDE.md: داده‌ی ساختگی ممنوع). مرورگر پس از باز شدن صفحه‌ی محصول یک درخواست «بزن و برو» می‌فرستد
 * (src/components/ViewBeacon.astro)؛ شمارش در متای `_cyh_view_count` می‌نشیند و فرانت‌اند در زمان build آن را از
 * GraphQL (`viewCount`) می‌خواند. یعنی رتبه‌ی «پربازدیدترین» تا build بعدی ثابت است، نه زنده.
 *
 * ⚠️ دفاع، به ترتیب (هیچ‌کدام کامل نیست؛ هدف ترتیب نسبی کالاهاست، نه آمار حسابداری):
 *   ۱) ربات و کلاینت بی User-Agent شمرده نمی‌شود.
 *   ۲) هر بازدیدکننده (IP) هر محصول را حداکثر یک‌بار در ۲۴ ساعت می‌شمارد.
 *   ۳) هر IP در ساعت حداکثر ۶۰ بازدید می‌شمارد (سیل علیه یک کالا).
 *   ۴) فقط محصول منتشرشده؛ اسلاگ ناشناس بی‌صدا نادیده گرفته می‌شود و پاسخ همیشه یکسان است (بی نشت اطلاعات).
 * ⚠️ بازدید مدیران وارد‌شده شمرده نمی‌شود (کارفرما و کارشناس صفحه را زیاد باز می‌کنند).
 * ⚠️ فیلد در GraphQL هست ولی در کوئری پایه‌ی فرانت‌اند نیست (دام «نردبان کوئری»، CLAUDE.md).
 * ---------------------------------------------------------------------------
 *
 * @package CraneYadakHeadless
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const CYH_VIEWS_META        = '_cyh_view_count';
const CYH_VIEWS_PER_IP_HOUR = 60;

/** User-Agent خالی یا شبیه ربات/ابزار؟ */
function cyh_views_is_bot( $ua ) {
	$ua = trim( (string) $ua );
	if ( '' === $ua ) {
		return true;
	}
	return (bool) preg_match( '/bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|curl|wget|python|java\/|httpclient|monitor|preview|facebookexternalhit|node-fetch|axios|go-http/i', $ua );
}

/**
 * یک بازدید را (در صورت مجاز بودن) می‌شمارد.
 *
 * @return array{ counted: bool, reason: string }
 */
function cyh_views_record( $slug, $ip, $ua, $is_admin = false ) {
	$slug = sanitize_title( (string) $slug );
	if ( '' === $slug || $is_admin || cyh_views_is_bot( $ua ) ) {
		return [ 'counted' => false, 'reason' => 'ignored' ];
	}
	// get_posts (name + publish) و نه get_page_by_path: فقط منتشرشده‌ها، و نوع پست را خودش می‌بندد.
	$found = get_posts( [ 'post_type' => 'product', 'name' => $slug, 'post_status' => 'publish', 'numberposts' => 1, 'no_found_rows' => true ] );
	$post  = $found ? $found[0] : null;
	if ( ! $post ) {
		return [ 'counted' => false, 'reason' => 'unknown' ];
	}

	$cap_key = 'cyh_vwcap_' . md5( (string) $ip );
	$cap     = (int) get_transient( $cap_key );
	if ( $cap >= CYH_VIEWS_PER_IP_HOUR ) {
		return [ 'counted' => false, 'reason' => 'rate' ];
	}
	set_transient( $cap_key, $cap + 1, HOUR_IN_SECONDS );

	$seen_key = 'cyh_vw_' . md5( $ip . '|' . $post->ID );
	if ( get_transient( $seen_key ) ) {
		return [ 'counted' => false, 'reason' => 'repeat' ];
	}
	set_transient( $seen_key, 1, DAY_IN_SECONDS );

	update_post_meta( $post->ID, CYH_VIEWS_META, (int) get_post_meta( $post->ID, CYH_VIEWS_META, true ) + 1 );
	return [ 'counted' => true, 'reason' => 'ok' ];
}

function cyh_rest_record_view( $request ) {
	$ua = isset( $_SERVER['HTTP_USER_AGENT'] ) ? (string) wp_unslash( $_SERVER['HTTP_USER_AGENT'] ) : '';
	cyh_views_record(
		(string) $request->get_param( 'slug' ),
		function_exists( 'cyh_client_ip' ) ? cyh_client_ip() : '0.0.0.0',
		$ua,
		function_exists( 'current_user_can' ) && current_user_can( 'edit_posts' )
	);
	// پاسخ همیشه یکسان: ربات نفهمد کدام اسلاگ هست و کدام شمرده شد.
	return new WP_REST_Response( [ 'ok' => true ], 202 );
}

function cyh_register_view_routes() {
	register_rest_route(
		'crane-yadak/v1',
		'/view',
		[
			'methods'             => 'POST',
			'permission_callback' => '__return_true',
			'callback'            => 'cyh_rest_record_view',
		]
	);
}
add_action( 'rest_api_init', 'cyh_register_view_routes' );

function cyh_register_views_graphql() {
	if ( ! function_exists( 'register_graphql_field' ) ) {
		return;
	}
	register_graphql_field(
		'CraneProduct',
		'viewCount',
		[
			'type'        => 'Int',
			'description' => 'شمار بازدید واقعی صفحه‌ی محصول (بدون ربات و تکراری) — برای مرتب‌سازی «پربازدیدترین».',
			'resolve'     => static function ( $post ) {
				return (int) get_post_meta( $post->ID, CYH_VIEWS_META, true );
			},
		]
	);
}
add_action( 'graphql_register_types', 'cyh_register_views_graphql' );
