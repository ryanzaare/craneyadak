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

/* ───────────────── ۲) انتشار نوشته: نویسنده، بازبین، دسته و عکس ───────────────── */

/** کارمند «کامل» = نقش و عکس دارد. فقط چنین کسی نام‌دار می‌شود. */
function cyh_staff_is_complete( $user_id ) {
	$p = cyh_staff_profile( (int) $user_id );
	return '' !== $p['role'] && $p['photo'] > 0;
}

/**
 * دلایلی که مقاله‌ی تازه نباید منتشر شود (۳۰ آذر ۱۴۰۵، کارفرما: «هر مقاله باید دسته و عکس داشته باشد؛ مقاله‌ها بازبینی هم
 * بگیرند»). تابع خالص: همه‌ی مسیرها (پنل، واردات) همین را می‌پرسند. خروجی: آرایه‌ی پیام؛ خالی = مجاز.
 *
 * @param int   $author_id     شناسه‌ی نویسنده‌ی وردپرس
 * @param int   $reviewer_id   شناسه‌ی بازبین (۰ = تعیین نشده)
 * @param int[] $category_ids  دسته‌های وردپرسی مقاله
 * @param int   $default_cat   دسته‌ی پیش‌فرض وردپرس («دسته‌بندی نشده») — دسته‌ی واقعی حساب نمی‌شود
 * @param int   $thumbnail_id  تصویر شاخص (۰ = ندارد)
 */
function cyh_staff_publish_problems( $author_id, $reviewer_id, $category_ids, $default_cat, $thumbnail_id ) {
	$out  = [];
	$real = array_filter( array_map( 'intval', (array) $category_ids ), static fn( $c ) => $c > 0 && $c !== (int) $default_cat );
	if ( ! $real ) {
		$out[] = 'دسته‌ی واقعی ندارد («دسته‌بندی نشده» دسته نیست).';
	}
	if ( (int) $thumbnail_id <= 0 ) {
		$out[] = 'تصویر شاخص ندارد.';
	}
	if ( (int) $reviewer_id <= 0 ) {
		$out[] = 'بازبین فنی تعیین نشده.';
	} elseif ( ! cyh_staff_is_complete( $reviewer_id ) ) {
		$out[] = 'بازبین فنی نقش یا عکس ندارد.';
	} elseif ( (int) $reviewer_id === (int) $author_id ) {
		$out[] = 'بازبین با نویسنده یکی است؛ بازبینی باید از دیگری باشد.';
	}
	$reason = cyh_staff_author_block_reason( $author_id );
	if ( '' !== $reason ) {
		$out[] = $reason;
	}
	return $out;
}

/**
 * ⚠️ فقط هنگام *رفتن به* انتشار (نه ویرایش مقاله‌ی منتشرشده): مقاله‌ی زنده‌ای که ایندکس شده نباید با یک ویرایش کوچک به
 * پیش‌نویس برگردد و از گوگل بیفتد. برای مقاله‌ی منتشرشده‌ی ناقص فقط یادآور می‌آید (cyh_staff_edit_notice).
 * واردات فایل خودش همین قواعد را پیش از نوشتن می‌سنجد؛ پرچم زیر جلوی سنجش دوباره‌ی میانه‌ی نوشتنش را می‌گیرد
 * (تصویر شاخص و دسته چند فراخوانی پس از ساخت نوشته گذاشته می‌شوند).
 */
function cyh_staff_guard_post( $data = [], $postarr = [] ) {
	$data = (array) $data;
	if ( ( $data['post_type'] ?? '' ) !== 'post' || ( $data['post_status'] ?? '' ) !== 'publish' || ! empty( $GLOBALS['cyh_content_import_running'] ) ) {
		return $data;
	}
	// ⚠️ ویرایشگر بلوکی (REST): تصویر شاخص و دسته در همین درخواست *پس از* ساخت نوشته گذاشته می‌شوند و فیلدهای ACF (بازبین) در
	// درخواست جداگانه‌ی بعدی ذخیره می‌شوند؛ این‌جا همه «خالی» دیده می‌شد و هر مقاله‌ی کامل به پیش‌نویس برمی‌گشت. REST را
	// cyh_staff_guard_rest می‌سنجد (از خود درخواست)، و بازبین را «اجباری» ACF.
	if ( defined( 'REST_REQUEST' ) && REST_REQUEST ) {
		return $data;
	}
	$post_id = (int) ( ( (array) $postarr )['ID'] ?? 0 );
	if ( $post_id && 'publish' === get_post_status( $post_id ) ) {
		return $data;
	}
	$postarr  = (array) $postarr;
	$thumb    = (int) ( $postarr['_thumbnail_id'] ?? ( $post_id ? get_post_meta( $post_id, '_thumbnail_id', true ) : 0 ) );
	$cats     = (array) ( $postarr['post_category'] ?? [] );
	$acf      = isset( $_POST['acf'] ) && is_array( $_POST['acf'] ) ? wp_unslash( $_POST['acf'] ) : [];
	$reviewer = (int) ( $acf['field_cyh_art_reviewer'] ?? 0 );
	$problems = cyh_staff_publish_problems( (int) ( $data['post_author'] ?? 0 ), $reviewer, $cats, (int) get_option( 'default_category' ), $thumb );
	if ( $problems ) {
		$data['post_status'] = 'draft';
		set_transient( 'cyh_staff_notice_' . get_current_user_id(), implode( ' ', $problems ), 120 );
	}
	return $data;
}
add_filter( 'wp_insert_post_data', 'cyh_staff_guard_post', 10, 2 );

/**
 * ویرایشگر بلوکی: همان قواعد دسته و عکس، از روی خود درخواست REST (`categories`، `featured_media`) یا مقدار فعلی نوشته.
 * بازبین این‌جا سنجیده نمی‌شود (ACF بعد از ذخیره‌ی نوشته می‌فرستدش)؛ فیلد «اجباری» ACF جلوی انتشار بی بازبین را در رابط می‌گیرد
 * و هشدار صفحه‌ی ویرایش برای مقاله‌ی منتشرشده‌ی ناقص می‌ماند.
 */
function cyh_staff_guard_rest( $prepared = null, $request = null ) {
	if ( ! is_object( $prepared ) || ! is_object( $request ) || ( $prepared->post_type ?? 'post' ) !== 'post' || ( $prepared->post_status ?? '' ) !== 'publish' || ! empty( $GLOBALS['cyh_content_import_running'] ) ) {
		return $prepared;
	}
	$post_id = (int) ( $prepared->ID ?? 0 );
	if ( $post_id && 'publish' === get_post_status( $post_id ) ) {
		return $prepared;
	}
	$cats  = $request->get_param( 'categories' );
	$cats  = null === $cats ? ( $post_id ? wp_list_pluck( (array) get_the_terms( $post_id, 'category' ), 'term_id' ) : [] ) : (array) $cats;
	$thumb = $request->get_param( 'featured_media' );
	$thumb = null === $thumb ? ( $post_id ? (int) get_post_meta( $post_id, '_thumbnail_id', true ) : 0 ) : (int) $thumb;
	$bad   = array_filter( cyh_staff_publish_problems( (int) ( $prepared->post_author ?? 0 ), 1, $cats, (int) get_option( 'default_category' ), $thumb ), static fn( $m ) => false === strpos( $m, 'بازبین' ) );
	if ( $bad ) {
		$prepared->post_status = 'draft';
		set_transient( 'cyh_staff_notice_' . get_current_user_id(), implode( ' ', $bad ), 120 );
	}
	return $prepared;
}
add_filter( 'rest_pre_insert_post', 'cyh_staff_guard_rest', 10, 2 );

/** ذخیره‌ی بازبین در پنل: همان قواعد (ACF خودش برای «اجباری» پیام می‌دهد؛ این‌جا کامل‌بودن و غیر از نویسنده‌بودن). */
function cyh_staff_validate_reviewer( $valid = true, $value = 0, $field = [], $input = '' ) {
	if ( true !== $valid || '' === (string) $value || 0 === (int) $value ) {
		return $valid;
	}
	if ( ! cyh_staff_is_complete( (int) $value ) ) {
		return 'این کاربر «نقش در کرین یدک» یا عکس ندارد؛ بازبین باید هر دو را داشته باشد (کاربران ← ویرایش).';
	}
	$author = isset( $_POST['post_author'] ) ? (int) $_POST['post_author'] : ( isset( $_POST['post_ID'] ) ? (int) get_post_field( 'post_author', (int) $_POST['post_ID'] ) : 0 );
	if ( $author && (int) $value === $author ) {
		return 'بازبین با نویسنده یکی است؛ بازبینی باید از دیگری باشد.';
	}
	return $valid;
}
add_filter( 'acf/validate_value/key=field_cyh_art_reviewer', 'cyh_staff_validate_reviewer', 10, 4 );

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
	if ( 'publish' === get_post_status( $post_id ) ) {
		$cats     = wp_list_pluck( (array) get_the_terms( $post_id, 'category' ), 'term_id' );
		$problems = cyh_staff_publish_problems( $author_id, (int) get_field( 'reviewer', $post_id ), $cats, (int) get_option( 'default_category' ), (int) get_post_meta( $post_id, '_thumbnail_id', true ) );
		if ( $problems ) {
			echo '<div class="notice notice-warning"><p><strong>این مقاله منتشر شده ولی ناقص است:</strong> ' . esc_html( implode( ' ', $problems ) ) . '</p></div>';
		}
	}
}
add_action( 'admin_notices', 'cyh_staff_edit_notice' );

/* ───────────────── ۶) کارکنان در گراف‌کیوال (جدا از `users` خود WPGraphQL) ───────────────── */

/*
 * ⚠️ چرا فهرست خودمان: WPGraphQL کاربرِ بدون نوشته‌ی *منتشرشده* را از پاسخ عمومی حذف می‌کند، پس مدیرعامل یا بازبینی که
 * خودش مقاله‌ای نیاورده در `users` نبود و نامش هرگز نمی‌توانست زیر مقاله بیاید. کارمندِ کامل (نقش + عکس) را خودش با گذاشتن
 * نقش و عکس عمومی کرده؛ فقط همین فیلدهای نمایشی و فقط برای او منتشر می‌شود — نه ایمیل، نه نام کاربری ورود.
 */

/** @return array|null  داده‌ی عمومی یک کارمند کامل، یا null. */
function cyh_staff_public( $user_id ) {
	$user = get_userdata( (int) $user_id );
	if ( ! $user || ! cyh_staff_is_complete( (int) $user_id ) ) {
		return null;
	}
	$p       = cyh_staff_profile( (int) $user_id );
	$photo   = (string) wp_get_attachment_url( $p['photo'] );
	$creds   = function_exists( 'get_field' ) ? get_field( 'credentials', 'user_' . (int) $user_id ) : [];
	$titles  = [];
	foreach ( (array) $creds as $row ) {
		$t = is_array( $row ) ? trim( (string) ( $row['title'] ?? '' ) ) : '';
		if ( '' !== $t ) {
			$titles[] = $t;
		}
	}
	$years = function_exists( 'get_field' ) ? (int) get_field( 'years_experience', 'user_' . (int) $user_id ) : 0;
	$url   = function_exists( 'get_field' ) ? trim( (string) get_field( 'profile_url', 'user_' . (int) $user_id ) ) : '';
	if ( '' === $photo ) {
		return null;
	}
	return [
		'slug'            => (string) $user->user_nicename,
		'name'            => (string) $user->display_name,
		'role'            => $p['role'],
		'jobTitle'        => $p['job_title'],
		'bio'             => (string) get_user_meta( (int) $user_id, 'description', true ),
		'photoUrl'        => $photo,
		'profileUrl'      => $url,
		'expertise'       => $titles,
		'yearsExperience' => $years > 0 ? $years : null,
	];
}

/** @return array[] همه‌ی کارکنان کامل. */
function cyh_staff_members() {
	$out = [];
	foreach ( get_users( [ 'meta_key' => 'staff_role', 'number' => 200 ] ) as $u ) {
		$m = cyh_staff_public( (int) $u->ID );
		if ( $m ) {
			$out[] = $m;
		}
	}
	return $out;
}

/** نامک کارمند کامل برای یک شناسه، یا null (بی‌نقش/بی‌عکس هرگز نام‌دار نمی‌شود). */
function cyh_staff_slug_of( $user_id ) {
	$m = cyh_staff_public( (int) $user_id );
	return $m ? $m['slug'] : null;
}

function cyh_staff_register_graphql() {
	if ( ! function_exists( 'register_graphql_object_type' ) ) {
		return;
	}
	register_graphql_object_type( 'CraneStaffMember', [
		'description' => 'کارمند کرین یدک با نقش و عکس — فقط فیلدهای نمایشی.',
		'fields'      => [
			'slug'            => [ 'type' => 'String' ],
			'name'            => [ 'type' => 'String' ],
			'role'            => [ 'type' => 'String' ],
			'jobTitle'        => [ 'type' => 'String' ],
			'bio'             => [ 'type' => 'String' ],
			'photoUrl'        => [ 'type' => 'String' ],
			'profileUrl'      => [ 'type' => 'String' ],
			'expertise'       => [ 'type' => [ 'list_of' => 'String' ] ],
			'yearsExperience' => [ 'type' => 'Int' ],
		],
	] );
	register_graphql_field( 'RootQuery', 'craneStaff', [
		'type'    => [ 'list_of' => 'CraneStaffMember' ],
		'resolve' => static function () {
			return cyh_staff_members();
		},
	] );
	register_graphql_field( 'Post', 'staffWriter', [
		'type'        => 'String',
		'description' => 'نامک نویسنده‌ی نام‌دار (نقش + عکس)؛ null = تحریریه.',
		'resolve'     => static function ( $post ) {
			return cyh_staff_slug_of( (int) get_post_field( 'post_author', (int) $post->databaseId ) );
		},
	] );
	register_graphql_field( 'Post', 'staffReviewer', [
		'type'        => 'String',
		'description' => 'نامک بازبین فنی (نقش + عکس)؛ null = بازبین تعیین نشده.',
		'resolve'     => static function ( $post ) {
			return cyh_staff_slug_of( (int) get_field( 'reviewer', (int) $post->databaseId ) );
		},
	] );
}
add_action( 'graphql_register_types', 'cyh_staff_register_graphql' );
