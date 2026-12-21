<?php
/**
 * تاریخ آخرین تغییر *واقعی* محتوای هر دسته (crane_category).
 *
 * چرا: وردپرس برای نوشته‌ها post_modified دارد ولی برای ترم هیچ تاریخی نگه نمی‌دارد. پس lastmod صفحه‌ی دسته در
 * sitemap فقط از محصول‌های پیوندشده قرض گرفته می‌شد و ویرایش متن خود دسته به گوگل خبر نمی‌داد (۳۰ آذر ۱۴۰۵).
 *
 * ⚠️ تاریخ با *ذخیره* عوض نمی‌شود، با *تغییر محتوا* عوض می‌شود. گوگل lastmod را فقط وقتی به کار می‌برد که همیشه درست
 * باشد؛ «همگام‌سازی دسته‌ها» یا زدن دکمه‌ی ذخیره بی هیچ ویرایش نباید همه‌ی دسته‌ها را «امروز» کند. برای همین اثر انگشت
 * نام + توضیح + متا سنجیده می‌شود.
 *
 * ⚠️ سنجش در shutdown است، نه در saved_term: ACF از راه REST فیلدها را پس از saved_term می‌نویسد و انتشار از فایل
 * (class-content-api.php) اصلاً saved_term را صدا نمی‌زند؛ فقط متا عوض می‌شود.
 *
 * @package CraneYadakHeadless
 */

defined( 'ABSPATH' ) || exit;

const CYH_TERM_MODIFIED     = '_cyh_content_modified';
const CYH_TERM_FINGERPRINT  = '_cyh_content_fingerprint';
const CYH_TERM_DATES_OPTION = 'cyh_term_dates_baseline';

/** با هر تغییر در روش ساخت اثر انگشت یکی بالا برود؛ وگرنه همه‌ی دسته‌ها در ذخیره‌ی بعدی «ویرایش‌شده» دیده می‌شوند. */
const CYH_TERM_DATES_VERSION = 2;

/**
 * اثر انگشت محتوای دسته؛ '' اگر ترم از این تاکسونومی نیست.
 *
 * کلید با «_» (داخلی) و sort_order (فقط ترتیب منو) محتوا نیستند. مقدار خالی با «نبودن» یکی گرفته می‌شود، چون اولین ذخیره‌ی
 * فرم ACF برای هر فیلد خالی یک ردیف خالی می‌سازد و بی این، همان ذخیره‌ی بی‌تغییر «ویرایش» حساب می‌شد. پایان خط هم یکسان
 * می‌شود: انتشار از فایل \n می‌نویسد و فرم مرورگر همان متن را با \r\n برمی‌گرداند.
 */
function cyh_term_fingerprint( $term_id ) {
	$term = get_term( (int) $term_id, 'crane_category' );
	if ( ! $term || is_wp_error( $term ) || 'crane_category' !== ( $term->taxonomy ?? '' ) ) {
		return '';
	}
	$meta = [];
	foreach ( (array) get_term_meta( (int) $term_id ) as $key => $values ) {
		if ( '_' === substr( (string) $key, 0, 1 ) || 'sort_order' === $key ) {
			continue;
		}
		$values = array_values( array_filter( (array) $values, static fn( $v ) => ! in_array( $v, [ '', '0', 0, null, [], 'a:0:{}' ], true ) ) );
		if ( $values ) {
			$meta[ (string) $key ] = $values;
		}
	}
	ksort( $meta );
	$text = (string) wp_json_encode( [ (string) $term->name, (string) ( $term->description ?? '' ), $meta ] );
	return md5( str_replace( '\r\n', '\n', $text ) ); // در JSON، پایان خط همین دو نویسه‌ی گریخته است.
}

/** ترمی که در این درخواست لمس شد؛ بی آرگومان = فهرست. */
function cyh_term_dates_touched( $term_id = 0, $reset = false ) {
	static $ids = [];
	if ( $reset ) {
		$ids = [];
	} elseif ( $term_id ) {
		$ids[ (int) $term_id ] = true;
	}
	return array_keys( $ids );
}

function cyh_term_dates_on_saved( $term_id = 0 ) {
	cyh_term_dates_touched( $term_id );
}
add_action( 'saved_crane_category', 'cyh_term_dates_on_saved' );

/** متای داخلی خود همین فایل نباید دوباره «لمس» حساب شود؛ همه‌ی کلیدهای «_» بیرون‌اند. */
function cyh_term_dates_on_meta( $meta_id = 0, $term_id = 0, $key = '' ) {
	if ( '_' !== substr( (string) $key, 0, 1 ) ) {
		cyh_term_dates_touched( $term_id );
	}
}
add_action( 'added_term_meta', 'cyh_term_dates_on_meta', 10, 3 );
add_action( 'updated_term_meta', 'cyh_term_dates_on_meta', 10, 3 );
add_action( 'deleted_term_meta', 'cyh_term_dates_on_meta', 10, 3 );

/** پایان درخواست: فقط ترمی که اثر انگشتش عوض شده تاریخ تازه می‌گیرد. */
function cyh_term_dates_flush() {
	foreach ( cyh_term_dates_touched() as $term_id ) {
		$now = cyh_term_fingerprint( $term_id );
		if ( '' === $now || (string) get_term_meta( $term_id, CYH_TERM_FINGERPRINT, true ) === $now ) {
			continue;
		}
		update_term_meta( $term_id, CYH_TERM_FINGERPRINT, $now );
		update_term_meta( $term_id, CYH_TERM_MODIFIED, gmdate( 'Y-m-d\TH:i:s\Z' ) );
	}
	cyh_term_dates_touched( 0, true );
}
add_action( 'shutdown', 'cyh_term_dates_flush' );

/**
 * یک بار پس از نصب (و پس از هر تغییر CYH_TERM_DATES_VERSION): اثر انگشت دسته‌های موجود *بی تاریخ تازه* ثبت می‌شود. تاریخ گذشته‌ی آن‌ها را نمی‌دانیم و ساختنش دروغ است؛
 * تا اولین ویرایش واقعی، سایت همان تاریخ محصول‌های پیوندشده را به کار می‌برد.
 */
function cyh_term_dates_baseline() {
	if ( CYH_TERM_DATES_VERSION === (int) get_option( CYH_TERM_DATES_OPTION ) ) {
		return;
	}
	$terms = get_terms( [ 'taxonomy' => 'crane_category', 'hide_empty' => false ] );
	if ( ! is_array( $terms ) || ! $terms ) {
		return; // تاکسونومی هنوز آماده نیست؛ درخواست بعدی دوباره امتحان می‌کند.
	}
	foreach ( $terms as $term ) {
		$print = cyh_term_fingerprint( $term->term_id );
		if ( '' !== $print ) {
			update_term_meta( $term->term_id, CYH_TERM_FINGERPRINT, $print );
		}
	}
	update_option( CYH_TERM_DATES_OPTION, CYH_TERM_DATES_VERSION );
}
add_action( 'init', 'cyh_term_dates_baseline', 99 );

/** تاریخ عمومی دسته، یا null. */
function cyh_term_modified( $term_id ) {
	$date = (string) get_term_meta( (int) $term_id, CYH_TERM_MODIFIED, true );
	return preg_match( '/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/', $date ) ? $date : null;
}

function cyh_term_dates_register_graphql() {
	if ( ! function_exists( 'register_graphql_field' ) ) {
		return;
	}
	register_graphql_field( 'CraneCategory', 'contentModified', [
		'type'        => 'String',
		'description' => 'آخرین تغییر واقعی محتوای دسته (UTC)؛ null = از زمان نصب این قابلیت ویرایش نشده.',
		'resolve'     => static function ( $term ) {
			return cyh_term_modified( (int) ( $term->databaseId ?? $term->term_id ?? 0 ) );
		},
	] );
}
add_action( 'graphql_register_types', 'cyh_term_dates_register_graphql' );
