<?php
/**
 * بازبینی موجودی — پیش‌فرض «موجود در انبار» + یادآوری پس از ۳۰ روز.
 *
 * ---------------------------------------------------------------------------
 * چرا این فایل (تصمیم کارفرما، ۱۸ آذر ۱۴۰۵)
 *
 * وضعیت موجودی پیش‌فرض از «نامشخص» به «موجود در انبار» عوض شد. پیش‌فرضِ
 * «موجود» اگر هیچ‌وقت بازبینی نشود، همان ادعای نادرستِ بی‌صدا می‌شود که قاعده‌ی ۲
 * CLAUDE.md از آن می‌ترسد (نشان «موجود در انبار» روی صفحه‌ای که انبارش خالی شده).
 * پس هر محصولِ «موجود» تاریخ آخرین تأیید دارد و پس از N روز (پیش‌فرض ۳۰) پنل
 * می‌خواهد دوباره دیده شود. همان الگوی صفحه‌ی «قیمت‌ها» (class-price-admin.php):
 *
 *   • فیلد ACF `stock_checked_at` — خودکار با هر تغییر وضعیت به «موجود» پر می‌شود.
 *   • صفحه‌ی «موجودی‌ها»: قدیمی‌ترین تأیید اول؛ «هنوز موجود است» فقط ردیف‌به‌ردیف.
 *     ⚠️ عمداً «تأیید همه» نیست: تأیید گروهی بازبینی را به تشریفات تبدیل می‌کند
 *     (همان استدلال صفحه‌ی قیمت‌ها).
 *   • بنر پنل + ویجت داشبورد.
 *
 * ⚠️ این فیلد در GraphQL نیست (show_in_graphql=0): فقط پنل به آن نیاز دارد. فیلد
 * تازه در کوئری فرانت‌اند یعنی تا نصب همین نسخه کل کاتالوگ خالی می‌شود
 * (دام «نردبان کوئری»، CLAUDE.md).
 *
 * ⚠️ مهاجرت یک‌باره: محصولاتی که هیچ‌وقت وضعیت موجودی نگرفته‌اند (مثل همه‌ی
 * محصولات واردشده از content/ تا امروز) «موجود در انبار» می‌شوند. وضعیت صریحِ
 * «نامشخص» یا «به‌سفارش» دست‌نخورده می‌ماند — آن‌ها را مدیر خودش گذاشته.
 * ---------------------------------------------------------------------------
 *
 * @package CraneYadakHeadless
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const CYH_STOCK_PAGE             = 'cyh-stock';
const CYH_STOCK_CHECKED_FIELD    = 'stock_checked_at';
const CYH_STOCK_CHECKED_BY_META  = '_cyh_stock_confirmed_by';
const CYH_STOCK_REVIEW_OPTION    = 'cyh_stock_review_days';
const CYH_STOCK_MIGRATED_OPTION  = 'cyh_stock_default_migrated';
const CYH_STOCK_MODELS_OPTION    = 'cyh_stock_models_migrated';
const CYH_STOCK_REVIEW_DEFAULT   = 30;

/** مدت اعتبار تأیید موجودی به روز؛ فقط مدیر کل تغییرش می‌دهد (۷ تا ۱۸۰). */
function cyh_stock_review_days() {
	$n = (int) get_option( CYH_STOCK_REVIEW_OPTION, CYH_STOCK_REVIEW_DEFAULT );
	return $n >= 7 && $n <= 180 ? $n : CYH_STOCK_REVIEW_DEFAULT;
}

/** تاریخ ACF (Ymd) → زمان یونیکس نیمه‌شب UTC؛ null اگر خالی یا نامعتبر. */
function cyh_stock_ymd_to_ts( $ymd ) {
	$ymd = preg_replace( '/\D/', '', cyh_to_latin_digits( (string) $ymd ) );
	if ( 8 !== strlen( $ymd ) ) {
		return null;
	}
	$ts = strtotime( substr( $ymd, 0, 4 ) . '-' . substr( $ymd, 4, 2 ) . '-' . substr( $ymd, 6, 2 ) . ' 00:00:00 UTC' );
	return false === $ts ? null : (int) $ts;
}

/**
 * آیا تأیید موجودی قدیمی شده؟ فقط «موجود در انبار» بازبینی می‌خواهد.
 * تاریخ خالی = قدیمی (محافظه‌کارانه: نامعلوم را سالم حساب نمی‌کنیم).
 *
 * @return array{ due: bool, days_left: int|null }
 */
function cyh_stock_review_state( $stock, $checked_ymd, $now = null, $days = null ) {
	$now  = null === $now ? time() : (int) $now;
	$days = null === $days ? cyh_stock_review_days() : (int) $days;
	if ( 'in_stock' !== (string) $stock ) {
		return [ 'due' => false, 'days_left' => null ];
	}
	$ts = cyh_stock_ymd_to_ts( $checked_ymd );
	if ( null === $ts ) {
		return [ 'due' => true, 'days_left' => null ];
	}
	// ⚠️ روز تقویمی تهران با روز تقویمی تهران مقایسه می‌شود، نه نیمه‌شب UTC با ساعت دقیق —
	// وگرنه اختلاف ۳:۳۰ ساعته‌ی تهران، «روز سی‌ام» را یک روز زودتر قرمز می‌کرد.
	$today_ts = cyh_stock_ymd_to_ts( cyh_stock_today( $now ) );
	$left     = $days - (int) floor( ( $today_ts - $ts ) / DAY_IN_SECONDS );
	return [ 'due' => $left < 0, 'days_left' => $left ];
}

/** تاریخ امروز به‌صورت Ymd (به وقت تهران، یعنی روزی که مدیر می‌بیند). */
function cyh_stock_today( $now = null ) {
	$now = null === $now ? time() : (int) $now;
	return gmdate( 'Ymd', $now + 12600 );
}

function cyh_stock_write_checked( $post_id, $user_id = null, $now = null ) {
	cyh_prices_write_field( (int) $post_id, CYH_STOCK_CHECKED_FIELD, cyh_stock_today( $now ) );
	update_post_meta( (int) $post_id, CYH_STOCK_CHECKED_BY_META, (int) ( null === $user_id ? get_current_user_id() : $user_id ) );
}

/**
 * ACF: وقتی وضعیت *واقعاً* به «موجود در انبار» عوض می‌شود (یا اولین بار ثبت می‌شود)،
 * تاریخ تأیید امروز می‌شود. ذخیره‌ی نوشته با همان وضعیت، ساعت را عقب نمی‌کشد —
 * وگرنه ویرایش یک غلط املایی، بازبینی انبار را «انجام‌شده» نشان می‌داد.
 * ⚠️ پارامترها پیش‌فرض دارند — دام CLAUDE.md: PHP 8 وگرنه fatal.
 */
function cyh_stock_track_change( $value = null, $post_id = 0, $field = [], $original = null ) {
	if ( ! is_numeric( $post_id ) || 'product' !== get_post_type( (int) $post_id ) ) {
		return $value;
	}
	$old = (string) get_post_meta( (int) $post_id, 'stock_status', true );
	if ( 'in_stock' === (string) $value && $old !== 'in_stock' ) {
		cyh_stock_write_checked( (int) $post_id );
	}
	return $value;
}
add_filter( 'acf/update_value/key=field_cyh_product_stock_status', 'cyh_stock_track_change', 10, 4 );

/**
 * یک ردیف صفحه‌ی «موجودی‌ها». **بدون بررسی دسترسی** — فراخوان مسئول است.
 *
 * @param array $input { action: 'confirm'|'save', stock_status }
 * @return array{ ok: bool, changed: bool, error: string|null }
 */
function cyh_stock_apply_row( $post_id, array $input, $user_id ) {
	$post_id = (int) $post_id;
	if ( 'product' !== get_post_type( $post_id ) ) {
		return [ 'ok' => false, 'changed' => false, 'error' => 'محصول پیدا نشد.' ];
	}
	$current = (string) cyh_product_field( $post_id, 'stock_status' );

	if ( 'confirm' === ( $input['action'] ?? '' ) ) {
		if ( 'in_stock' !== $current ) {
			return [ 'ok' => false, 'changed' => false, 'error' => 'فقط «موجود در انبار» تأیید می‌شود.' ];
		}
		cyh_stock_write_checked( $post_id, $user_id );
		return [ 'ok' => true, 'changed' => true, 'error' => null ];
	}

	$stock = (string) ( $input['stock_status'] ?? '' );
	if ( in_array( $stock, [ 'in_stock', 'on_order', 'unknown' ], true ) && $stock !== $current ) {
		cyh_prices_write_field( $post_id, 'stock_status', $stock ); // فیلتر ACF تاریخ را می‌گذارد
		if ( 'in_stock' === $stock ) {
			update_post_meta( $post_id, CYH_STOCK_CHECKED_BY_META, (int) $user_id );
		}
		return [ 'ok' => true, 'changed' => true, 'error' => null ];
	}
	return [ 'ok' => true, 'changed' => false, 'error' => null ];
}

/** محصولات منتشرشده‌ی «موجود در انبار»، قدیمی‌ترین تأیید اول (بی‌تاریخ بالاتر از همه). */
function cyh_stock_rows( $now = null ) {
	$now  = null === $now ? time() : (int) $now;
	$rows = [];
	foreach ( get_posts( [ 'post_type' => 'product', 'post_status' => 'publish', 'posts_per_page' => -1 ] ) as $post ) {
		$stock = (string) cyh_product_field( $post->ID, 'stock_status' );
		if ( 'in_stock' !== $stock ) {
			continue;
		}
		$checked = (string) cyh_product_field( $post->ID, CYH_STOCK_CHECKED_FIELD );
		$state   = cyh_stock_review_state( $stock, $checked, $now );
		$rows[]  = [
			'id'           => (int) $post->ID,
			'name'         => get_the_title( $post->ID ),
			'sku'          => (string) cyh_product_field( $post->ID, 'sku' ),
			'stock'        => $stock,
			'checked_ts'   => cyh_stock_ymd_to_ts( $checked ),
			'confirmed_by' => (int) get_post_meta( $post->ID, CYH_STOCK_CHECKED_BY_META, true ),
			'due'          => $state['due'],
			'days_left'    => $state['days_left'],
		];
	}
	usort(
		$rows,
		static function ( $a, $b ) {
			return ( $a['checked_ts'] ?? 0 ) <=> ( $b['checked_ts'] ?? 0 );
		}
	);
	return $rows;
}

/** چند محصول بازبینی می‌خواهند. */
function cyh_stock_due_count( $now = null ) {
	$n = 0;
	foreach ( cyh_stock_rows( $now ) as $r ) {
		if ( $r['due'] ) {
			$n++;
		}
	}
	return $n;
}

/**
 * مهاجرت یک‌باره‌ی پیش‌فرض: محصول بی‌وضعیت → «موجود در انبار»؛ و محصولِ «موجود»ِ بی‌تاریخ
 * تاریخ امروز می‌گیرد تا ساعت ۳۰ روزه از همین‌جا شروع شود (نه اینکه صبح اول همه قرمز باشند).
 * ⚠️ فقط وضعیتِ *خالی* عوض می‌شود؛ «نامشخص» یا «به‌سفارش» را مدیر صریحاً گذاشته.
 *
 * @return int تعداد محصول تغییرکرده
 */
function cyh_stock_run_default_migration() {
	$changed = 0;
	foreach ( get_posts( [ 'post_type' => 'product', 'post_status' => [ 'publish', 'draft', 'pending', 'private' ], 'posts_per_page' => -1 ] ) as $post ) {
		$raw = (string) get_post_meta( $post->ID, 'stock_status', true );
		if ( '' === $raw ) {
			cyh_prices_write_field( $post->ID, 'stock_status', 'in_stock' );
			$changed++;
		} elseif ( 'in_stock' === $raw && '' === (string) get_post_meta( $post->ID, CYH_STOCK_CHECKED_FIELD, true ) ) {
			cyh_stock_write_checked( $post->ID, 0 );
			$changed++;
		}
	}
	return $changed;
}

function cyh_stock_maybe_migrate() {
	if ( '1' === (string) get_option( CYH_STOCK_MIGRATED_OPTION, '' ) ) {
		return;
	}
	$changed = cyh_stock_run_default_migration();
	update_option( CYH_STOCK_MIGRATED_OPTION, '1' );
	// سایت استاتیک است: «موجود در انبار» تا rebuild بعدی روی صفحه نمی‌آید.
	if ( $changed && function_exists( 'cyh_maybe_schedule_deploy' ) ) {
		cyh_maybe_schedule_deploy();
	}
}
add_action( 'admin_init', 'cyh_stock_maybe_migrate' );

/**
 * مهاجرت یک‌باره‌ی دوم (کارفرما، ۸ دی ۱۴۰۵: پیش‌فرض «موجود» است، نه «نامشخص»): خط انتشار مدل‌های صفحه‌ی مشترک را «نامشخص»
 * می‌ساخت و مهاجرت اول آن را انتخاب صریح مدیر می‌دانست.
 * ⚠️ فقط مدل‌ها، و فقط «نامشخص»ی که هرگز تاریخ تأیید نگرفته. مدلی که یک بار «موجود» بوده و بعد «نامشخص» شده تاریخ دارد؛ آن را
 * مدیر عوض کرده و دست نمی‌خورد.
 *
 * @return int تعداد مدل تغییرکرده
 */
function cyh_stock_run_models_migration() {
	$changed = 0;
	foreach ( get_posts( [ 'post_type' => 'product', 'post_status' => [ 'publish', 'draft', 'pending', 'private' ], 'posts_per_page' => -1 ] ) as $post ) {
		if ( '' !== cyh_variant_parent( $post->ID )
			&& 'unknown' === (string) get_post_meta( $post->ID, 'stock_status', true )
			&& '' === (string) get_post_meta( $post->ID, CYH_STOCK_CHECKED_FIELD, true ) ) {
			cyh_prices_write_field( $post->ID, 'stock_status', 'in_stock' );
			cyh_stock_write_checked( $post->ID, 0 );
			$changed++;
		}
	}
	return $changed;
}

function cyh_stock_maybe_migrate_models() {
	if ( '1' === (string) get_option( CYH_STOCK_MODELS_OPTION, '' ) ) {
		return;
	}
	$changed = cyh_stock_run_models_migration();
	update_option( CYH_STOCK_MODELS_OPTION, '1' );
	if ( $changed && function_exists( 'cyh_maybe_schedule_deploy' ) ) {
		cyh_maybe_schedule_deploy();
	}
}
add_action( 'admin_init', 'cyh_stock_maybe_migrate_models' );

/* =========================================================================
   منو، ذخیره، بنر، ویجت
   ========================================================================= */
function cyh_stock_menu() {
	add_submenu_page(
		'edit.php?post_type=product',
		'موجودی‌ها',
		'موجودی‌ها',
		'edit_posts',
		CYH_STOCK_PAGE,
		'cyh_stock_render'
	);
}
add_action( 'admin_menu', 'cyh_stock_menu' );

function cyh_stock_handle_post() {
	if ( ! current_user_can( 'edit_posts' ) ) {
		wp_die( 'دسترسی ندارید.' );
	}
	check_admin_referer( 'cyh_stock_save' );

	$user    = get_current_user_id();
	$results = [ 'saved' => 0, 'errors' => [] ];

	if ( isset( $_POST['review_days'] ) && current_user_can( 'manage_options' ) ) {
		update_option( CYH_STOCK_REVIEW_OPTION, max( 7, min( 180, (int) $_POST['review_days'] ) ) );
	}

	$confirm_id = isset( $_POST['confirm'] ) ? (int) $_POST['confirm'] : 0;
	$rows       = isset( $_POST['rows'] ) && is_array( $_POST['rows'] ) ? wp_unslash( $_POST['rows'] ) : [];
	$targets    = $confirm_id ? [ $confirm_id => [ 'action' => 'confirm' ] ] : $rows;

	foreach ( $targets as $id => $input ) {
		$id = (int) $id;
		if ( ! current_user_can( 'edit_post', $id ) ) {
			continue;
		}
		$r = cyh_stock_apply_row( $id, is_array( $input ) ? $input : [], $user );
		if ( $r['error'] ) {
			$results['errors'][] = get_the_title( $id ) . ': ' . $r['error'];
		} elseif ( $r['changed'] ) {
			$results['saved']++;
		}
	}

	if ( $results['saved'] && function_exists( 'cyh_maybe_schedule_deploy' ) ) {
		cyh_maybe_schedule_deploy();
	}

	set_transient( 'cyh_stock_result_' . $user, $results, MINUTE_IN_SECONDS );
	wp_safe_redirect( admin_url( 'edit.php?post_type=product&page=' . CYH_STOCK_PAGE ) );
	exit;
}
add_action( 'admin_post_cyh_stock_save', 'cyh_stock_handle_post' );

function cyh_stock_admin_notice() {
	if ( ! current_user_can( 'edit_posts' ) ) {
		return;
	}
	$due = cyh_stock_due_count();
	if ( ! $due ) {
		return;
	}
	printf(
		'<div class="notice notice-warning"><p><strong>کرین یدک — موجودی:</strong> %s <a href="%s">بازبینی موجودی‌ها ←</a></p></div>',
		esc_html( sprintf( '%d محصول بیش از %d روز است «موجود در انبار» مانده و بازبینی نشده.', $due, cyh_stock_review_days() ) ),
		esc_url( admin_url( 'edit.php?post_type=product&page=' . CYH_STOCK_PAGE ) )
	);
}
add_action( 'admin_notices', 'cyh_stock_admin_notice' );

function cyh_stock_dashboard_widget() {
	if ( ! current_user_can( 'edit_posts' ) ) {
		return;
	}
	wp_add_dashboard_widget(
		'cyh_stock_widget',
		'کرین یدک — بازبینی موجودی',
		static function () {
			printf(
				'<p>نیازمند بازبینی: <strong>%d</strong> · مهلت: %d روز</p><p><a class="button" href="%s">صفحه‌ی موجودی‌ها</a></p>',
				(int) cyh_stock_due_count(),
				(int) cyh_stock_review_days(),
				esc_url( admin_url( 'edit.php?post_type=product&page=' . CYH_STOCK_PAGE ) )
			);
		}
	);
}
add_action( 'wp_dashboard_setup', 'cyh_stock_dashboard_widget' );

/* =========================================================================
   رندر صفحه
   ========================================================================= */
function cyh_stock_render() {
	$user   = get_current_user_id();
	$result = get_transient( 'cyh_stock_result_' . $user );
	delete_transient( 'cyh_stock_result_' . $user );
	$now    = time();
	$rows   = cyh_stock_rows( $now );
	$stocks = [ 'in_stock' => 'موجود در انبار', 'on_order' => 'تامین به‌سفارش', 'unknown' => 'نامشخص' ];

	echo '<div class="wrap"><h1>موجودی‌ها</h1>';
	echo '<p>هر محصولِ «موجود در انبار» تاریخ آخرین تأیید دارد. اگر بیش از <strong>'
		. (int) cyh_stock_review_days() . ' روز</strong> تأیید نشود، این‌جا و در داشبورد یادآوری می‌شود. '
		. 'انبار را ببینید؛ اگر هنوز هست «هنوز موجود است» را بزنید و اگر نیست وضعیت را عوض کنید.</p>';

	if ( is_array( $result ) ) {
		if ( $result['saved'] ) {
			printf( '<div class="notice notice-success"><p>%d ردیف ذخیره شد. سایت چند دقیقه بعد به‌روز می‌شود.</p></div>', (int) $result['saved'] );
		}
		foreach ( (array) $result['errors'] as $err ) {
			printf( '<div class="notice notice-error"><p>%s</p></div>', esc_html( $err ) );
		}
	}

	echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
	wp_nonce_field( 'cyh_stock_save' );
	echo '<input type="hidden" name="action" value="cyh_stock_save">';

	if ( current_user_can( 'manage_options' ) ) {
		printf(
			'<p><label>مهلت بازبینی: <input type="number" min="7" max="180" name="review_days" value="%d" style="width:5em"> روز</label></p>',
			(int) cyh_stock_review_days()
		);
	}

	if ( ! $rows ) {
		echo '<p>هیچ محصول منتشرشده‌ای در حالت «موجود در انبار» نیست.</p>';
	} else {
		echo '<table class="widefat striped"><thead><tr>'
			. '<th>محصول</th><th>وضعیت</th><th>آخرین تأیید</th><th>مهلت</th><th></th>'
			. '</tr></thead><tbody>';
		foreach ( $rows as $r ) {
			$id = (int) $r['id'];
			if ( $r['due'] ) {
				$badge = '<span style="color:#b32d2e;font-weight:700">نیازمند بازبینی</span>';
			} elseif ( null !== $r['days_left'] && $r['days_left'] <= 5 ) {
				$badge = '<span style="color:#996800;font-weight:700">' . (int) $r['days_left'] . ' روز مانده</span>';
			} else {
				$badge = '<span style="color:#00713c">' . (int) $r['days_left'] . ' روز مانده</span>';
			}
			$who = $r['confirmed_by'] ? get_userdata( $r['confirmed_by'] ) : null;

			echo '<tr>';
			printf( '<td><a href="%s">%s</a><br><code>%s</code></td>', esc_url( get_edit_post_link( $id ) ), esc_html( $r['name'] ), esc_html( $r['sku'] ) );
			echo '<td><select name="rows[' . $id . '][stock_status]">';
			foreach ( $stocks as $key => $label ) {
				printf( '<option value="%s"%s>%s</option>', esc_attr( $key ), selected( $r['stock'], $key, false ), esc_html( $label ) );
			}
			echo '</select></td>';
			printf(
				'<td>%s<br><small>%s</small></td>',
				esc_html( cyh_prices_fa_date( $r['checked_ts'] ) ),
				esc_html( $who ? $who->display_name : '—' )
			);
			printf( '<td>%s</td>', $badge );
			printf(
				'<td><button type="submit" class="button" name="confirm" value="%d" title="انبار را دیده‌ام و هنوز موجود است">هنوز موجود است</button></td>',
				$id
			);
			echo '</tr>';
		}
		echo '</tbody></table>';
		echo '<p><button type="submit" class="button button-primary">ذخیره‌ی تغییر وضعیت‌ها</button></p>';
	}
	echo '</form></div>';
}
