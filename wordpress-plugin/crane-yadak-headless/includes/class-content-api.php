<?php
/**
 * سیستم محتوا — مرحله‌ی ۳: اندپوینت احرازشده برای انتشار فایل‌های content/ (docs/content-system.md).
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * چرا
 * ═══════════════════════════════════════════════════════════════════════════
 * کارفرما (۲۷ آبان ۱۴۰۵): «کپی/پیست کند است؛ سیستمی که از فایل تا سایت را بی دخالت دستی انجام دهد — برای
 * هر نوع محتوا». ابزار ورود JSON (class-content-import-hub.php) فقط از پنل و فقط برای موجودیت‌های *موجود*
 * کار می‌کرد، عنوان/چکیده/مشخصات/گالری محصول را نمی‌نوشت و مقاله را نمی‌شناخت.
 *
 * این فایل همان `cyh_hub_blocks_to_acf()` را (یک مسیر تبدیل بلوک، نه دو) از راه REST در دسترس اسکریپت
 * انتشار می‌گذارد — با «رمز برنامه»ی وردپرس (Application Password) و قابلیت edit_others_posts.
 *
 * ═══════════════════════════════════════════════════════════════════════════
 * قواعد ایمنی
 * ═══════════════════════════════════════════════════════════════════════════
 *  • پیش‌فرض dry-run: فقط گزارش. نوشتن با `apply: true`.
 *  • ساختن موجودیت تازه فقط با `create: true` و فقط محصول، برند، مقاله. دسته ساخته نمی‌شود — تاکسونومی
 *    مرجعش وردپرس است (CLAUDE.md).
 *  • مالکیت: موجودیتی که پیش از این از فایل منتشر نشده (مثلاً SAGA1-L12 که دستی ساخته شد)، یا پس از آخرین
 *    انتشار در پنل ویرایش شده، **بازنویسی نمی‌شود** مگر با `force: true`. فایل مرجع است، ولی کار دست انسان
 *    بی‌صدا پاک نمی‌شود.
 *  • هر خطای بلوک = آن موجودیت اصلاً نوشته نمی‌شود (نیمه‌نوشتن، صفحه‌ی نیمه‌خالی می‌سازد).
 *
 * @package CraneYadakHeadless
 */

defined( 'ABSPATH' ) || exit;

const CYH_CONTENT_HASH   = '_cyh_content_hash';
const CYH_CONTENT_SYNCED = '_cyh_content_synced';
const CYH_MEDIA_SHA      = '_cyh_sha256';

/** ریشه‌ی payload → نوع موجودیت. */
function cyh_content_roots() {
	return [ 'products' => 'product', 'brands' => 'brand', 'categories' => 'category', 'articles' => 'article' ];
}

function cyh_content_permission() {
	return current_user_can( 'edit_others_posts' );
}

/** پیدا کردن موجودیت: [شناسه‌ی ACF (int یا «crane_category_N»)، نوع نوشته یا null]. */
function cyh_content_locate( $kind, $slug ) {
	if ( 'category' === $kind ) {
		$term = get_term_by( 'slug', $slug, 'crane_category' );
		return ( $term && ! is_wp_error( $term ) ) ? [ 'crane_category_' . $term->term_id, null, (int) $term->term_id ] : [ 0, null, 0 ];
	}
	$type  = 'article' === $kind ? 'post' : $kind;
	$posts = get_posts( [
		'post_type'      => $type,
		'name'           => $slug,
		'post_status'    => [ 'publish', 'draft', 'pending', 'private' ],
		'posts_per_page' => 1,
	] );
	return $posts ? [ (int) $posts[0]->ID, $type, (int) $posts[0]->ID ] : [ 0, $type, 0 ];
}

function cyh_content_meta_get( $kind, $id, $key ) {
	return 'category' === $kind ? get_term_meta( $id, $key, true ) : get_post_meta( $id, $key, true );
}

function cyh_content_meta_set( $kind, $id, $key, $val ) {
	return 'category' === $kind ? update_term_meta( $id, $key, $val ) : update_post_meta( $id, $key, $val );
}

/** نام فایل گالری → شناسه‌ی پیوست با کلید رسانه (همان کلیدی که هنگام بارگذاری از نام فایل ساخته می‌شود). */
function cyh_content_media_id( $file ) {
	$key = cyh_media_make_key( basename( (string) $file ) );
	return $key ? cyh_media_by_key( $key ) : 0;
}

/**
 * انتشار یک payload.
 *
 * @param array $payload { products|brands|categories|articles: { slug: { _post, _product, blocks } } }
 * @param array $opt     { apply: bool, create: bool, force: bool }
 * @return array { ok: bool, rows: [[kind, slug, field, msg]], written: int, errors: int }
 */
function cyh_content_import( $payload, $opt = [] ) {
	$apply  = ! empty( $opt['apply'] );
	$create = ! empty( $opt['create'] );
	$force  = ! empty( $opt['force'] );
	$rows   = [];
	$errors = 0;
	$done   = 0;

	if ( ! function_exists( 'update_field' ) ) {
		return [ 'ok' => false, 'rows' => [ [ '—', '—', '—', 'ACF فعال نیست.' ] ], 'written' => 0, 'errors' => 1 ];
	}

	foreach ( cyh_content_roots() as $root => $kind ) {
		foreach ( (array) ( $payload[ $root ] ?? [] ) as $slug => $entity ) {
			$slug   = sanitize_title( (string) $slug );
			$entity = (array) $entity;
			$fail   = function ( $msg ) use ( &$rows, &$errors, $kind, $slug ) {
				$rows[] = [ $kind, $slug, '—', '✗ ' . $msg ];
				$errors++;
			};

			// ── ۱. بلوک‌ها پیش از هر نوشتنی تبدیل و سنجیده می‌شوند ──
			$acf_rows = [];
			if ( isset( $entity['blocks'] ) ) {
				list( $acf_rows, $block_errors ) = cyh_hub_blocks_to_acf( $entity['blocks'] );
				if ( $block_errors ) {
					foreach ( $block_errors as $m ) {
						$fail( $m );
					}
					continue;
				}
			}

			// ── ۲. گالری: همه‌ی تصاویر باید از قبل در کتابخانه باشند ──
			$product = (array) ( $entity['_product'] ?? [] );
			$gallery = [];
			foreach ( (array) ( $product['gallery'] ?? [] ) as $g ) {
				$att = cyh_content_media_id( is_array( $g ) ? ( $g['file'] ?? '' ) : $g );
				if ( ! $att ) {
					$fail( 'تصویر گالری «' . esc_html( is_array( $g ) ? ( $g['file'] ?? '' ) : $g ) . '» در کتابخانه‌ی رسانه نیست — اسکریپت انتشار باید اول بارگذاری کند.' );
					continue 2;
				}
				$gallery[] = $att;
			}

			// ⚠️ برند و دسته هم پیش از هر نوشتنی حل می‌شوند (۲۸ آبان ۱۴۰۵): نسخه‌ی اول کد فنی را می‌نوشت و *بعد* به دسته‌ی
			// ناموجود می‌رسید — آزمون «دسته‌ی ناموجود» محصول نیمه‌نوشته را گرفت.
			$brand_id = 0;
			if ( ! empty( $product['brand'] ) ) {
				$brand = get_posts( [ 'post_type' => 'brand', 'name' => sanitize_title( $product['brand'] ), 'post_status' => [ 'publish', 'draft' ], 'posts_per_page' => 1 ] );
				if ( ! $brand ) {
					$fail( 'برند «' . esc_html( $product['brand'] ) . '» در وردپرس نیست.' );
					continue;
				}
				$brand_id = (int) $brand[0]->ID;
			}
			$cat_ids = [];
			foreach ( (array) ( $product['categories'] ?? [] ) as $cs ) {
				$t = get_term_by( 'slug', sanitize_title( $cs ), 'crane_category' );
				if ( ! $t || is_wp_error( $t ) ) {
					$fail( 'دسته‌ی «' . esc_html( $cs ) . '» در وردپرس نیست.' );
					continue 2;
				}
				$cat_ids[] = (int) $t->term_id;
			}

			// ── برچسب اصالت (۲۹ آبان ۱۴۰۵) ── فرستنده و گیرنده‌ی L12 از فایل بی برچسب «اصلی» منتشر شدند؛ برچسب ادعای
			// تجاری کارفرماست و در فایل محتوا ثبت می‌شود. فقط دو مقدار مجاز؛ هر مقدار دیگر = خطا پیش از هر نوشتن (نه نیمه‌نوشتن).
			$authenticity = null;
			if ( isset( $product['authenticity'] ) ) {
				$authenticity = (string) $product['authenticity'];
				if ( ! in_array( $authenticity, [ 'original', 'non_original' ], true ) ) {
					$fail( 'برچسب اصالت «' . esc_html( $authenticity ) . '» مجاز نیست — original یا non_original.' );
					continue;
				}
			}

			// ── گونه‌ی صفحه‌ی مشترک (۳ دی ۱۴۰۵، O86) ── پیش از هر نوشتنی سنجیده می‌شود: رابطه‌ی خراب مدل را از سایت پنهان می‌کند.
			// صفحه‌ی مشترک می‌تواند در همین واردات ساخته شود (dry-run هنوز آن را در پایگاه داده ندارد)، پس نامک‌های همین بار هم پذیرفته‌اند.
			$variant_of    = isset( $product['variant_of'] ) ? sanitize_title( (string) $product['variant_of'] ) : null;
			$variant_label = sanitize_text_field( (string) ( $product['variant_label'] ?? '' ) );
			if ( null !== $variant_of && '' !== $variant_of ) {
				$pending = [];
				foreach ( (array) ( $payload[ $root ] ?? [] ) as $ps => $pe ) {
					if ( empty( $pe['_product']['variant_of'] ) ) {
						$pending[] = sanitize_title( (string) $ps );
					}
				}
				$variant_problem = cyh_variant_problem( $slug, $variant_of, $variant_label, $pending );
				if ( '' !== $variant_problem ) {
					$fail( 'گونه: ' . $variant_problem );
					continue;
				}
			}

			// ── ۳. پیدا کردن یا ساختن ──
			$created = false;
			list( $target, $post_type, $raw_id ) = cyh_content_locate( $kind, $slug );
			$post = (array) ( $entity['_post'] ?? [] );
			$hash = md5( wp_json_encode( $entity ) );

			// ── نویسنده‌ی مقاله (۳۰ آذر ۱۴۰۵) ── پیش از هر نوشتنی حل می‌شود: نامک کاربر وردپرس باید «نقش در کرین یدک» و عکس
			// داشته باشد، وگرنه مقاله به نام کسی منتشر می‌شد که روی سایت نمی‌آید یا بی‌عکس نشان داده می‌شد. فقط وقتی در فایل
			// هست؛ فایل بی author نویسنده‌ای را که در پنل گذاشته‌اند پاک نمی‌کند (همان دام sku: '' در ۳۰ آبان).
			$author_id = 0;
			if ( 'article' === $kind && ! empty( $post['author'] ) ) {
				$author_user = get_user_by( 'slug', sanitize_title( (string) $post['author'] ) );
				if ( ! $author_user ) {
					$fail( 'نویسنده‌ی «' . esc_html( (string) $post['author'] ) . '» کاربر وردپرس نیست (نامک کاربر را بنویسید).' );
					continue;
				}
				$author_profile = cyh_staff_profile( (int) $author_user->ID );
				if ( '' === $author_profile['role'] ) {
					$fail( 'کاربر «' . esc_html( (string) $post['author'] ) . '» «نقش در کرین یدک» ندارد؛ بی نقش روی سایت نمی‌آید. نقش را در پروفایلش بگذارید.' );
					continue;
				}
				$photo_reason = cyh_staff_author_block_reason( (int) $author_user->ID );
				if ( '' !== $photo_reason ) {
					$fail( $photo_reason );
					continue;
				}
				$author_id = (int) $author_user->ID;
			}

			// ── دسته، تصویر شاخص و بازبین مقاله (۳۰ آذر ۱۴۰۵، کارفرما: «هر مقاله دسته، عکس و بازبینی دارد») ── همه پیش از
			// هر نوشتنی حل می‌شوند؛ مقدار نامعتبر = خطا و هیچ چیز نوشته نمی‌شود. فقط وقتی در فایل هست (فایل بی آن‌ها چیزی را
			// که در پنل گذاشته‌اند پاک نمی‌کند).
			$art_cat_ids  = [];
			$art_thumb    = 0;
			$art_reviewer = 0;
			if ( 'article' === $kind ) {
				if ( ! empty( $post['category'] ) ) {
					$cat_term = get_term_by( 'name', sanitize_text_field( (string) $post['category'] ), 'category' );
					if ( ! $cat_term || is_wp_error( $cat_term ) || (int) $cat_term->term_id === (int) get_option( 'default_category' ) ) {
						$fail( 'دسته‌ی مجله‌ی «' . esc_html( (string) $post['category'] ) . '» در وردپرس نیست (یا همان «دسته‌بندی نشده» است). دسته‌ها را مدیر در «نوشته‌ها ← دسته‌ها» می‌سازد.' );
						continue;
					}
					$art_cat_ids = [ (int) $cat_term->term_id ];
				}
				if ( ! empty( $post['featured'] ) ) {
					$art_thumb = cyh_content_media_id( (string) $post['featured'] );
					if ( ! $art_thumb ) {
						$fail( 'تصویر شاخص «' . esc_html( (string) $post['featured'] ) . '» در کتابخانه‌ی رسانه نیست — اسکریپت انتشار باید اول بارگذاری کند.' );
						continue;
					}
				}
				if ( ! empty( $post['reviewer'] ) ) {
					$rev_user = get_user_by( 'slug', sanitize_title( (string) $post['reviewer'] ) );
					if ( ! $rev_user || ! cyh_staff_is_complete( (int) $rev_user->ID ) ) {
						$fail( 'بازبین «' . esc_html( (string) $post['reviewer'] ) . '» کاربر وردپرس با «نقش در کرین یدک» و عکس نیست.' );
						continue;
					}
					$art_reviewer = (int) $rev_user->ID;
					if ( $author_id && $art_reviewer === $author_id ) {
						$fail( 'بازبین با نویسنده یکی است؛ بازبینی باید از دیگری باشد.' );
						continue;
					}
				}
			}

			if ( ! $target ) {
				if ( 'category' === $kind ) {
					$fail( 'دسته در وردپرس نیست. دسته ساخته نمی‌شود — تاکسونومی مرجعش پنل وردپرس است.' );
					continue;
				}
				if ( ! $create ) {
					$fail( 'در وردپرس نیست. برای ساختن، انتشار با create اجرا شود.' );
					continue;
				}
				if ( '' === trim( (string) ( $post['title'] ?? '' ) ) ) {
					$fail( 'برای ساختن، title لازم است.' );
					continue;
				}
				if ( ! $apply ) {
					$rows[] = [ $kind, $slug, 'post', 'ساخته می‌شود — ' . ( $variant_of ? "گونه‌ی {$variant_of} ({$variant_label})" : count( $acf_rows ) . ' بلوک' ) ];
					$done++;
					continue;
				}
				$GLOBALS['cyh_content_import_running'] = true; // قواعد انتشار را خود واردات پیش‌تر سنجیده (class-staff.php)
				$raw_id = wp_insert_post( [
					'post_type'    => $post_type,
					'post_name'    => $slug,
					'post_title'   => sanitize_text_field( $post['title'] ),
					'post_excerpt' => sanitize_text_field( (string) ( $post['excerpt'] ?? '' ) ),
					'post_author'  => $author_id ? $author_id : get_current_user_id(),
					// بی status صریح: پیش‌نویس — مقاله‌ی تازه پیش از انتشار عمومی دیده می‌شود.
					'post_status'  => in_array( (string) ( $post['status'] ?? '' ), [ 'publish', 'draft', 'pending' ], true ) ? (string) $post['status'] : 'draft',
				] );
				unset( $GLOBALS['cyh_content_import_running'] );
				if ( ! $raw_id || is_wp_error( $raw_id ) ) {
					$fail( 'ساختن نوشته ناموفق بود.' );
					continue;
				}
				$target  = (int) $raw_id;
				$created = true;
				$rows[] = [ $kind, $slug, 'post', 'ساخته شد (#' . (int) $raw_id . ')' ];
			} else {
				// ── ۴. مالکیت ──
				$prev_hash = (string) cyh_content_meta_get( $kind, $raw_id, CYH_CONTENT_HASH );
				$synced    = (string) cyh_content_meta_get( $kind, $raw_id, CYH_CONTENT_SYNCED );
				$modified  = $post_type ? (string) get_post_field( 'post_modified_gmt', $raw_id ) : '';
				/* ⚠️ قفل «دستی ساخته شده و هرگز از فایل منتشر نشده» برداشته شد (کارفرما، ۳۰ آذر ۱۴۰۵: «remove the guard that rejects
				   manually written contents»). پیش‌تر هر دسته یا برند ساخته‌ی پنل بار اول فقط با force دستی منتشر می‌شد و push خودکار
				   قرمز می‌شد. حالا نخستین انتشار از فایل بی force مجاز است؛ متن قدیمی ویرایشگر همچنان پشتیبان می‌گیرد (_cyh_content_backup).
				   قفل دوم (ویرایش در پنل پس از آخرین انتشار از فایل) سر جایش است: فایل ویرایش بعدیِ پنل را بی تصمیم انسان پاک نمی‌کند. */
				if ( '' !== $prev_hash && $post_type && $synced && $modified && $modified > $synced && ! $force ) {
					$fail( "پس از آخرین انتشار ({$synced}) در پنل ویرایش شده ({$modified}) — بازنویسی فقط با force." );
					continue;
				}
				if ( $prev_hash === $hash && ! $force ) {
					$rows[] = [ $kind, $slug, '—', 'بی‌تغییر' ];
					continue;
				}
			}

			// ── ۵. نوشتن (یا گزارش) ──
			$what = [];
			if ( $post_type && $post ) {
				$what[] = 'عنوان/چکیده';
				$update = [
					'ID'           => $target,
					'post_title'   => sanitize_text_field( (string) ( $post['title'] ?? get_the_title( $target ) ) ),
					'post_excerpt' => sanitize_text_field( (string) ( $post['excerpt'] ?? '' ) ),
				];
				if ( $author_id ) {
					$what[]                = 'نویسنده';
					$update['post_author'] = $author_id;
				}
				/* ⚠️ متن ویرایشگر (۲۸ آبان ۱۴۰۵): محتوای فایل در بلوک‌هاست. اگر متن قدیمی ویرایشگر بماند، صفحه هر دو را نشان
				   می‌دهد — متن قدیمی SAGA1-L12 (با Ni-MH و ادعاهای حذف‌شده) بالای بلوک‌های تازه. پس فایل متن ویرایشگر را هم
				   تعیین می‌کند؛ نسخه‌ی قبلی یک بار در متا نگه داشته می‌شود تا برگشت‌پذیر باشد. */
				if ( array_key_exists( 'content', $post ) ) {
					$old = (string) get_post_field( 'post_content', $target );
					if ( '' !== trim( $old ) ) {
						$what[] = 'متن ویرایشگر جایگزین شد (پشتیبان در متا)';
						$apply && update_post_meta( $target, '_cyh_content_backup', $old );
					}
					$update['post_content'] = wp_kses( (string) $post['content'], cyh_import_allowed_html() );
				}
				if ( $apply ) {
					$GLOBALS['cyh_content_import_running'] = true;
					wp_update_post( $update );
					unset( $GLOBALS['cyh_content_import_running'] );
				}
			}
			if ( 'article' === $kind ) {
				if ( $art_cat_ids ) {
					$what[] = 'دسته‌ی مجله';
					$apply && wp_set_object_terms( $target, $art_cat_ids, 'category' );
				}
				if ( $art_thumb ) {
					$what[] = 'تصویر شاخص';
					$apply && update_post_meta( $target, '_thumbnail_id', $art_thumb );
				}
				if ( $art_reviewer ) {
					$what[] = 'بازبین';
					$apply && update_field( 'reviewer', $art_reviewer, $target );
				}
			}
			if ( 'product' === $kind && $product ) {
				if ( isset( $product['sku'] ) ) {
					$what[] = 'کد فنی';
					$apply && update_field( 'sku', sanitize_text_field( (string) $product['sku'] ), $target );
				}
				// ── نام‌های دیگر (قاعده‌ی ۱۱، ۷ آذر ۱۴۰۵): گونه‌های نوشتاری جستجو — هر خط یکی. فقط اگر در فایل هست، تا
				//    آنچه کارفرما در پنل نوشته با فایل بی aka پاک نشود (همان دام sku: '' در ۳۰ آبان).
				if ( isset( $product['aka'] ) && is_array( $product['aka'] ) ) {
					$what[] = 'نام‌های دیگر';
					$aka = array_values( array_filter( array_map( static fn( $v ) => sanitize_text_field( (string) $v ), $product['aka'] ) ) );
					$apply && update_field( 'aka', implode( "\n", $aka ), $target );
				}
				if ( null !== $authenticity ) {
					$what[] = 'اصالت';
					$apply && update_field( 'authenticity', $authenticity, $target );
				}
				if ( null !== $variant_of ) {
					$what[] = '' === $variant_of ? 'صفحه‌ی جدا (گونه نیست)' : "گونه‌ی {$variant_of} ({$variant_label})";
					$apply && update_field( 'variant_of', $variant_of, $target );
					$apply && update_field( 'variant_label', '' === $variant_of ? '' : $variant_label, $target );
				}
				// ⚠️ موجودی فقط هنگام *ساختن*: مدل تازه «موجود» است (کارفرما، ۸ دی ۱۴۰۵) و خود صفحه‌ی مشترک «نامشخص»، چون موجودی مال هر مدل است.
				// پس از آن موجودی مال پنل است و فایل هرگز بازنویسی‌اش نمی‌کند.
				if ( $created && in_array( (string) ( $product['stock_status'] ?? '' ), [ 'in_stock', 'on_order', 'unknown' ], true ) ) {
					$what[] = 'موجودی آغازین';
					$apply && update_field( 'stock_status', (string) $product['stock_status'], $target );
				}
				if ( $brand_id ) {
					$what[] = 'برند';
					$apply && update_field( 'brand', [ $brand_id ], $target );
				}
				if ( $cat_ids ) {
					$what[] = 'دسته';
					$apply && wp_set_object_terms( $target, $cat_ids, 'crane_category' );
				}
				if ( isset( $product['specs'] ) ) {
					$specs = [];
					foreach ( (array) $product['specs'] as $s ) {
						$l = sanitize_text_field( (string) ( $s['label'] ?? '' ) );
						$v = sanitize_text_field( (string) ( $s['value'] ?? '' ) );
						if ( '' !== $l && '' !== $v ) {
							$specs[] = [ 'spec_label' => $l, 'spec_value' => $v ];
						}
					}
					$what[] = count( $specs ) . ' مشخصه';
					$apply && update_field( 'technical_specs', $specs, $target );
				}
				if ( $gallery ) {
					$what[] = count( $gallery ) . ' تصویر گالری';
					$apply && update_field( 'gallery', $gallery, $target );
				}
			}
			if ( isset( $entity['blocks'] ) ) {
				$what[] = count( $acf_rows ) . ' بلوک';
				$apply && update_field( 'content_blocks', $acf_rows, $target );
			}

			if ( $apply ) {
				cyh_content_meta_set( $kind, $raw_id, CYH_CONTENT_HASH, $hash );
				if ( $post_type ) {
					clean_post_cache( $raw_id );
					cyh_content_meta_set( $kind, $raw_id, CYH_CONTENT_SYNCED, (string) get_post_field( 'post_modified_gmt', $raw_id ) );
				}
			}
			$rows[] = [ $kind, $slug, '—', ( $apply ? 'نوشته شد' : 'نوشته می‌شود' ) . ' — ' . implode( '، ', $what ) ];
			$done++;
		}
	}

	foreach ( array_keys( (array) $payload ) as $k ) {
		if ( '_' !== substr( (string) $k, 0, 1 ) && ! array_key_exists( $k, cyh_content_roots() ) ) {
			$rows[] = [ '—', '—', (string) $k, '⚠ ریشه‌ی ناشناخته — نادیده گرفته شد' ];
		}
	}

	// ⚠️ supports: اسکریپت انتشار پیش از نوشتن می‌سنجد. افزونه‌ی قدیمی variant_of را بی‌صدا نادیده می‌گرفت و مدل‌ها را با صفحه‌ی
	// نازک جدا منتشر می‌کرد؛ بدتر، اثر انگشت همان فایل ذخیره می‌شد و پس از به‌روزرسانی «بی‌تغییر» می‌ماند.
	return [ 'ok' => 0 === $errors, 'rows' => $rows, 'written' => $done, 'errors' => $errors, 'supports' => [ 'variant_of' ] ];
}

/**
 * وضعیت تصاویر: کدام از قبل در کتابخانه است؟
 * ⚠️ نام یکسان با محتوای متفاوت (sha256 ذخیره‌شده فرق دارد) خطاست، نه «موجود» — وگرنه نسخه‌ی تازه‌ی یک
 * تصویر بی‌صدا هرگز بارگذاری نمی‌شد. نسخه‌ی تازه = نام تازه (قاعده‌ی ۴).
 *
 * @param array $files [ { name, sha256 } ]
 */
function cyh_content_media_lookup( $files ) {
	$out = [];
	foreach ( (array) $files as $f ) {
		$name = basename( (string) ( $f['name'] ?? '' ) );
		$sha  = strtolower( (string) ( $f['sha256'] ?? '' ) );
		$key  = cyh_media_make_key( $name );
		$id   = $key ? cyh_media_by_key( $key ) : 0;
		$row  = [ 'name' => $name, 'key' => $key, 'id' => $id ?: null, 'url' => null, 'status' => $id ? 'exists' : 'missing' ];
		if ( $id ) {
			$row['url'] = wp_get_attachment_url( $id );
			$stored     = (string) get_post_meta( $id, CYH_MEDIA_SHA, true );
			if ( '' === $stored ) {
				$row['status'] = 'exists-unverified'; // بارگذاری دستی پیش از سیستم محتوا
			} elseif ( $sha && $stored !== $sha ) {
				$row['status'] = 'conflict';
			}
		}
		$out[] = $row;
	}
	return $out;
}

function cyh_rest_content_import( WP_REST_Request $request ) {
	$payload = $request->get_param( 'payload' );
	if ( ! is_array( $payload ) ) {
		return new WP_Error( 'cyh_content_payload', 'payload باید شیء JSON باشد.', [ 'status' => 400 ] );
	}
	$result = cyh_content_import( $payload, [
		'apply'  => (bool) $request->get_param( 'apply' ),
		'create' => (bool) $request->get_param( 'create' ),
		'force'  => (bool) $request->get_param( 'force' ),
	] );
	return rest_ensure_response( $result );
}

function cyh_rest_content_media( WP_REST_Request $request ) {
	return rest_ensure_response( [ 'files' => cyh_content_media_lookup( (array) $request->get_param( 'files' ) ) ] );
}

/** پس از بارگذاری با /wp/v2/media: اثر انگشت و alt روی پیوست. */
function cyh_rest_content_media_meta( WP_REST_Request $request ) {
	$id  = (int) $request->get_param( 'id' );
	$sha = strtolower( (string) $request->get_param( 'sha256' ) );
	if ( ! $id || 'attachment' !== get_post_field( 'post_type', $id ) ) {
		return new WP_Error( 'cyh_content_media', 'پیوست پیدا نشد.', [ 'status' => 404 ] );
	}
	if ( preg_match( '/^[a-f0-9]{64}$/', $sha ) ) {
		update_post_meta( $id, CYH_MEDIA_SHA, $sha );
	}
	$alt = sanitize_text_field( (string) $request->get_param( 'alt' ) );
	if ( '' !== $alt ) {
		update_post_meta( $id, '_wp_attachment_image_alt', $alt );
	}
	return rest_ensure_response( [ 'id' => $id, 'key' => get_post_meta( $id, CYH_MEDIA_KEY, true ), 'url' => wp_get_attachment_url( $id ) ] );
}

function cyh_register_content_routes() {
	foreach ( [
		'/content/import'     => 'cyh_rest_content_import',
		'/content/media'      => 'cyh_rest_content_media',
		'/content/media-meta' => 'cyh_rest_content_media_meta',
	] as $route => $cb ) {
		register_rest_route( 'crane-yadak/v1', $route, [
			'methods'             => 'POST',
			'callback'            => $cb,
			'permission_callback' => 'cyh_content_permission',
		] );
	}
}
add_action( 'rest_api_init', 'cyh_register_content_routes' );
