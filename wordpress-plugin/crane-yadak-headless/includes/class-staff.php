<?php
/**
 * کارکنان کرین یدک — نقش، عکس اجباری و «نویسنده‌ی هر مقاله» در پنل.
 *
 * ═══════════════════════════════════════════════════════════════════════
 * چرا این فایل وجود دارد (کارفرما، ۳۰ آذر ۱۴۰۵)
 * ═══════════════════════════════════════════════════════════════════════
 * همه‌ی مقاله‌ها زیر نام طراح سایت منتشر می‌شد و صفحه او را «کارشناس فنی» می‌نامید، در حالی که او متخصص جرثقیل نیست.
 * نام روی مقاله ادعاست («این را فلانی نوشته یا بازبینی کرده») و گوگل همان را می‌سنجد؛ پس:
 *
 *  ۱) هر کاربری که باید روی سایت دیده شود در پروفایلش یک «نقش در کرین یدک» دارد (مدیرعامل، نویسنده، …). کاربرِ بی نقش
 *     (مثل مدیر سایت) هرگز روی صفحه‌ی عمومی به‌عنوان نویسنده نمی‌آید.
 *  ۲) کاربرِ دارای نقش **عکس ندارد = ذخیره نمی‌شود**، و مقاله‌ای که نویسنده‌اش عکس ندارد منتشر نمی‌ماند (پیش‌نویس می‌شود).
 *     عکس را سایت از وردپرس می‌خواند؛ عکس آدم دیگری یا عکس بانک تصویر جعل هویت است (README، AuthorBox.astro).
 *  ۳) ستون «نویسنده‌ی نمایشی» در فهرست نوشته‌ها می‌گوید روی سایت چه نامی می‌آید یا «تحریریه».
 *
 * ⚠️ نقش وردپرس (مجوز ورود و ویرایش) با «نقش در کرین یدک» (برچسب عمومی) یکی نیست. اولی را وردپرس می‌دهد، دومی را این فایل؛
 * یک کارشناس می‌تواند نقش وردپرسی «کارشناس فنی» و نقش کرین‌یدکی «نویسنده» داشته باشد.
 *
 * ⚠️ فیلدها (`staff_role`، `photo`، `job_title`) گروه ACF «پروفایل کارکنان» هستند و روی کاربر (usermeta) ذخیره می‌شوند؛ این
 * فایل فقط می‌خواندشان — به خود ACF وابسته نیست تا افزونه‌ی ACF موقتاً خاموش باشد و صفحه نشکند.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** نقش‌های کرین یدک: کلید ← برچسب فارسی. کلید به ACF و سایت می‌رود؛ تغییرش داده‌ی موجود را بی‌معنا می‌کند. */
function cyh_staff_roles() {
	return [
		'ceo'      => 'مدیرعامل',
		'writer'   => 'نویسنده',
		'editor'   => 'سردبیر',
		'reviewer' => 'بازبین فنی',
		'sales'    => 'کارشناس فروش',
		'other'    => 'سایر',
	];
}

/** برچسب فارسی یک نقش؛ ناشناخته = رشته‌ی خالی. */
function cyh_staff_role_label( $role ) {
	$roles = cyh_staff_roles();
	$role  = (string) $role;
	return isset( $roles[ $role ] ) ? $roles[ $role ] : '';
}

/**
 * وضعیت کارمند از روی شناسه‌ی کاربر.
 *
 * @return array{role:string,photo:int,job_title:string}
 */
function cyh_staff_profile( $user_id = 0 ) {
	$user_id = (int) $user_id;
	$role    = (string) get_user_meta( $user_id, 'staff_role', true );
	return [
		'role'      => isset( cyh_staff_roles()[ $role ] ) ? $role : '',
		'photo'     => (int) get_user_meta( $user_id, 'photo', true ),
		'job_title' => (string) get_user_meta( $user_id, 'job_title', true ),
	];
}

/**
 * آیا این نقش و این عکس یک پروفایل ناقص‌اند؟ (نقش دارد، عکس ندارد.)
 * تابع خالص: همه‌ی مسیرها (فرم کاربر، انتشار نوشته، واردات فایل) همین را می‌پرسند.
 */
function cyh_staff_missing_photo( $role, $photo_id ) {
	return '' !== (string) $role && (int) $photo_id <= 0;
}

/**
 * دلیل مسدودشدن انتشار برای یک نویسنده؛ رشته‌ی خالی = مشکلی نیست.
 * نویسنده‌ی بی‌نقش (مثل مدیر سایت) مسدود نمی‌شود، چون روی سایت اصلاً به‌عنوان نویسنده نمی‌آید («تحریریه»).
 */
function cyh_staff_author_block_reason( $user_id ) {
	$p = cyh_staff_profile( $user_id );
	if ( cyh_staff_missing_photo( $p['role'], $p['photo'] ) ) {
		return 'نویسنده‌ی این مقاله در پروفایلش عکس ندارد. عکس واقعی او را در «کاربران ← ویرایش ← پروفایل کارکنان» بارگذاری کنید.';
	}
	return '';
}

/* ───────────────── ۱) فرم کاربر: عکس برای کاربر دارای نقش اجباری است ───────────────── */

function cyh_staff_validate_profile( $errors = null, $update = false, $user = null ) {
	if ( ! is_object( $errors ) || ! isset( $_POST['acf'] ) || ! is_array( $_POST['acf'] ) ) {
		return;
	}
	$acf   = wp_unslash( $_POST['acf'] );
	$role  = isset( $acf['field_cyh_au_role'] ) ? sanitize_text_field( (string) $acf['field_cyh_au_role'] ) : '';
	$photo = isset( $acf['field_cyh_au_photo'] ) ? (int) $acf['field_cyh_au_photo'] : 0;
	if ( cyh_staff_missing_photo( $role, $photo ) ) {
		$errors->add( 'cyh_staff_photo', 'کارمندی که «نقش در کرین یدک» دارد باید عکس داشته باشد. عکس را بارگذاری کنید، یا نقش را «بی نقش» بگذارید تا روی سایت نیاید.' );
	}
}
add_action( 'user_profile_update_errors', 'cyh_staff_validate_profile', 10, 3 );

/* ───────────────── ۲) انتشار نوشته: نویسنده‌ی بی‌عکس = پیش‌نویس ───────────────── */

function cyh_staff_guard_post( $data = [], $postarr = [] ) {
	$data = (array) $data;
	if ( ( $data['post_type'] ?? '' ) !== 'post' || ( $data['post_status'] ?? '' ) !== 'publish' ) {
		return $data;
	}
	$reason = cyh_staff_author_block_reason( (int) ( $data['post_author'] ?? 0 ) );
	if ( '' !== $reason ) {
		$data['post_status'] = 'draft';
		set_transient( 'cyh_staff_notice_' . get_current_user_id(), $reason, 120 );
	}
	return $data;
}
add_filter( 'wp_insert_post_data', 'cyh_staff_guard_post', 10, 2 );

function cyh_staff_admin_notice() {
	$msg = (string) get_transient( 'cyh_staff_notice_' . get_current_user_id() );
	if ( '' === $msg ) {
		return;
	}
	delete_transient( 'cyh_staff_notice_' . get_current_user_id() );
	echo '<div class="notice notice-error"><p><strong>مقاله منتشر نشد و پیش‌نویس ماند.</strong> ' . esc_html( $msg ) . '</p></div>';
}
add_action( 'admin_notices', 'cyh_staff_admin_notice' );

/* ───────────────── ۳) ستون «نویسنده‌ی نمایشی» در فهرست نوشته‌ها ───────────────── */

/** متن ستون برای یک نویسنده — تابع خالص برای آزمون. */
function cyh_staff_writer_cell( $name, $role, $photo_id ) {
	$label = cyh_staff_role_label( $role );
	if ( '' === $label ) {
		return 'تحریریه‌ی کرین یدک — نویسنده‌ی نام‌دار تعیین نشده';
	}
	if ( cyh_staff_missing_photo( $role, $photo_id ) ) {
		return (string) $name . ' (' . $label . ') — ⚠ بی‌عکس؛ منتشر نمی‌شود';
	}
	return (string) $name . ' — ' . $label;
}

function cyh_staff_post_columns( $columns = [] ) {
	$out = [];
	foreach ( (array) $columns as $key => $label ) {
		if ( 'author' === $key ) {
			$out['cyh_writer'] = 'نویسنده‌ی نمایشی در سایت';
			continue;
		}
		$out[ $key ] = $label;
	}
	if ( ! isset( $out['cyh_writer'] ) ) {
		$out['cyh_writer'] = 'نویسنده‌ی نمایشی در سایت';
	}
	return $out;
}
add_filter( 'manage_post_posts_columns', 'cyh_staff_post_columns' );

function cyh_staff_post_column_value( $column = '', $post_id = 0 ) {
	if ( 'cyh_writer' !== $column ) {
		return;
	}
	$author_id = (int) get_post_field( 'post_author', (int) $post_id );
	$user      = get_userdata( $author_id );
	$p         = cyh_staff_profile( $author_id );
	echo esc_html( cyh_staff_writer_cell( $user ? $user->display_name : '', $p['role'], $p['photo'] ) );
}
add_action( 'manage_post_posts_custom_column', 'cyh_staff_post_column_value', 10, 2 );

/* ───────────────── ۴) ستون‌های فهرست کاربران ───────────────── */

function cyh_staff_user_columns( $columns = [] ) {
	$columns                = (array) $columns;
	$columns['cyh_staff_role'] = 'نقش در کرین یدک';
	$columns['cyh_staff_photo'] = 'عکس';
	return $columns;
}
add_filter( 'manage_users_columns', 'cyh_staff_user_columns' );

function cyh_staff_user_column_value( $value = '', $column = '', $user_id = 0 ) {
	if ( 'cyh_staff_role' !== $column && 'cyh_staff_photo' !== $column ) {
		return $value;
	}
	$p = cyh_staff_profile( (int) $user_id );
	if ( 'cyh_staff_role' === $column ) {
		return '' === $p['role'] ? '—' : esc_html( cyh_staff_role_label( $p['role'] ) );
	}
	if ( '' === $p['role'] ) {
		return '—';
	}
	return $p['photo'] > 0 ? '✓' : '⚠ ندارد';
}
add_filter( 'manage_users_custom_column', 'cyh_staff_user_column_value', 10, 3 );

/* ───────────────── ۵) یادآور هنگام ویرایش مقاله ───────────────── */

function cyh_staff_edit_notice() {
	$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
	if ( ! $screen || 'post' !== $screen->post_type || 'post' !== $screen->base ) {
		return;
	}
	$post_id = (int) get_the_ID();
	if ( $post_id <= 0 ) {
		return;
	}
	$author_id = (int) get_post_field( 'post_author', $post_id );
	$user      = get_userdata( $author_id );
	$p         = cyh_staff_profile( $author_id );
	echo '<div class="notice notice-info"><p><strong>نویسنده‌ی نمایشی در سایت:</strong> '
		. esc_html( cyh_staff_writer_cell( $user ? $user->display_name : '', $p['role'], $p['photo'] ) )
		. ' — برای تغییر، «نویسنده» (Author) همین صفحه را عوض کنید.</p></div>';
}
add_action( 'admin_notices', 'cyh_staff_edit_notice' );
