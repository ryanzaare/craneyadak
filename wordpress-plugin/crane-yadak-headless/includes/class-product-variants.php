<?php
/**
 * گونه‌های یک صفحه‌ی مشترک (کارفرما، ۳ دی ۱۴۰۵؛ backlog O86).
 *
 * چند مدل که یک راهنما، یک عکس و یک نیت جستجو دارند (گیرنده‌ی ساگا L4، L6، L6B، L8 و L8B) روی *یک* صفحه می‌آیند، ولی هر مدل
 * همچنان یک نوشته‌ی «محصول» جداست با قیمت، موجودی و کد فنی خودش. پس سبد، پرداخت، اعتبار قیمت، سقف درگاه و صفحه‌ی
 * «قیمت‌ها» همان کد قبلی‌اند و سفارش خودش نام مدل را دارد. تنها داده‌ی تازه دو متن است:
 *   variant_of    نامک محصول صفحه‌ی مشترک
 *   variant_label نام کوتاه مدل روی پلاک (L6B)
 *
 * ⚠️ متن ساده و فیلد GraphQL تخت، نه relationship: شکل relationship در WPGraphQL به نسخه و Sync گروه وابسته است و در این
 * پروژه سه بار صفحه خالی کرد. این دو مستقیم از متا خوانده می‌شوند و بی Sync هم کار می‌کنند.
 * ⚠️ این ووکامرس «variable product» نیست و نباید شود (docs/architecture.md بخش ۳.۵).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** نامک صفحه‌ی مشترک این محصول؛ رشته‌ی خالی = محصول معمولی. */
function cyh_variant_parent( $post_id ) {
	return trim( (string) get_post_meta( (int) $post_id, 'variant_of', true ) );
}

/** مدل‌های منتشرشده‌ی یک صفحه‌ی مشترک، به ترتیب نام کوتاه (L4، L6، L6B…)؛ آرایه‌ی خالی = محصول معمولی. */
function cyh_variant_models( $post_id ) {
	$slug = (string) get_post_field( 'post_name', (int) $post_id );
	if ( '' === $slug ) {
		return [];
	}
	$models = get_posts( [ 'post_type' => 'product', 'post_status' => 'publish', 'meta_key' => 'variant_of', 'meta_value' => $slug, 'posts_per_page' => -1 ] ); // phpcs:ignore WordPress.DB.SlowDBQuery
	usort(
		$models,
		static function ( $a, $b ) {
			return strnatcasecmp( (string) get_post_meta( $a->ID, 'variant_label', true ), (string) get_post_meta( $b->ID, 'variant_label', true ) );
		}
	);
	return $models;
}

/**
 * چرا این رابطه پذیرفتنی نیست؟ رشته‌ی خالی = درست است.
 *
 * ⚠️ این‌جا و نه فقط در سایت: مدلی که صفحه‌ی مشترکش پیدا نشود از سایت پنهان می‌شود (src/lib/variants.ts)، پس یک نامک غلط در
 * پنل یعنی کالایی که بی‌صدا فروخته نمی‌شود. همان لحظه‌ی ذخیره گرفته می‌شود.
 *
 * @param string $slug    نامک خود مدل.
 * @param string $parent  نامک صفحه‌ی مشترک.
 * @param string $label   نام کوتاه مدل.
 * @param array  $pending نامک‌هایی که در همین واردات ساخته می‌شوند (dry-run هنوز آن‌ها را در پایگاه داده ندارد).
 */
function cyh_variant_problem( $slug, $parent, $label, $pending = [] ) {
	if ( '' === $parent ) {
		return '';
	}
	if ( '' === trim( (string) $label ) ) {
		return 'نام کوتاه مدل خالی است؛ خریدار مدل را با همین نام انتخاب می‌کند.';
	}
	if ( $slug === $parent ) {
		return 'محصول نمی‌تواند گونه‌ی خودش باشد.';
	}
	// مدلی که خودش صفحه‌ی مشترک چند مدل دیگر است، اگر گونه شود، آن مدل‌ها بی‌صفحه می‌مانند.
	if ( '' !== $slug && get_posts( [ 'post_type' => 'product', 'post_status' => 'publish', 'meta_key' => 'variant_of', 'meta_value' => $slug, 'posts_per_page' => 1 ] ) ) { // phpcs:ignore WordPress.DB.SlowDBQuery
		return 'این محصول خودش صفحه‌ی مشترک چند مدل است و نمی‌تواند گونه‌ی صفحه‌ی دیگری شود.';
	}
	$found = get_posts( [ 'post_type' => 'product', 'name' => $parent, 'post_status' => 'publish', 'posts_per_page' => 1 ] );
	if ( ! $found ) {
		return in_array( $parent, $pending, true ) ? '' : "محصول منتشرشده‌ای با نامک «{$parent}» نیست.";
	}
	if ( '' !== cyh_variant_parent( $found[0]->ID ) ) {
		return "«{$parent}» خودش گونه‌ی صفحه‌ی دیگری است؛ نامک خود صفحه‌ی مشترک را بنویسید.";
	}
	return '';
}

/** اعتبارسنجی هنگام ذخیره در پنل. $_POST['acf'] شکل خود ACF است؛ فقط خوانده و پاک‌سازی می‌شود. */
function cyh_variant_validate_field( $valid, $value = '', $field = [], $input = '' ) {
	if ( true !== $valid ) {
		return $valid;
	}
	$parent = sanitize_title( trim( (string) $value ) );
	// phpcs:disable WordPress.Security.NonceVerification.Missing -- nonce را خود ACF پیش از این فیلتر سنجیده است.
	$post_id = (int) ( $_POST['post_ID'] ?? $_POST['post_id'] ?? 0 );
	$label   = sanitize_text_field( wp_unslash( (string) ( $_POST['acf']['field_cyh_product_variant_label'] ?? '' ) ) );
	// phpcs:enable
	$problem = cyh_variant_problem( $post_id ? (string) get_post_field( 'post_name', $post_id ) : '', $parent, $label );
	return '' === $problem ? $valid : $problem;
}
add_filter( 'acf/validate_value/key=field_cyh_product_variant_of', 'cyh_variant_validate_field', 10, 4 );

function cyh_register_variant_graphql() {
	if ( ! function_exists( 'register_graphql_field' ) ) {
		return;
	}
	$fields = [
		'variantOf'    => [ 'variant_of', 'نامک محصول صفحه‌ی مشترک؛ خالی = محصول معمولی با صفحه‌ی خودش.' ],
		'variantLabel' => [ 'variant_label', 'نام کوتاه مدل در صفحه‌ی مشترک (مثلاً L6B).' ],
	];
	foreach ( $fields as $name => $def ) {
		register_graphql_field(
			'CraneProduct',
			$name,
			[
				'type'        => 'String',
				'description' => $def[1],
				'resolve'     => static function ( $post ) use ( $def ) {
					$v = trim( (string) get_post_meta( (int) ( $post->databaseId ?? $post->ID ), $def[0], true ) );
					return '' === $v ? null : $v;
				},
			]
		);
	}
}
add_action( 'graphql_register_types', 'cyh_register_variant_graphql' );
