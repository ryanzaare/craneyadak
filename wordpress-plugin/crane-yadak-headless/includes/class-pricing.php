<?php
/**
 * قیمت‌گذاری — تنها مرجع سمت سرور برای «این قطعه چند است و آیا آنلاین
 * پرداخت‌پذیر است؟». ایست ۲ در docs/backlog.md.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ چرا این فایل ساخته شد
 *
 * `class-quote-requests.php` قیمت را خودش حساب می‌کرد و **متفاوت** از
 * `computePrice()` در `src/lib/wp.ts`: `sale_price` را هر وقت پر بود
 * برمی‌داشت — بدون بازه‌ی تاریخ تخفیف و بدون شرط «کمتر از قیمت عادی» —
 * و محصول پیش‌نویس را هم می‌پذیرفت. برای برآورد استعلام بی‌خطر بود؛ برای
 * پرداخت یعنی کسر مبلغی متفاوت از آنچه صفحه نشان داده.
 *
 * قانون این فایل: **هم‌رفتار با computePrice**. هر تغییر در یکی، باید در
 * دیگری هم اعمال شود — هارنس (بررسی‌های قیمت) و تست‌های TS هر دو همان
 * موارد مرزی را می‌آزمایند.
 *
 * ---------------------------------------------------------------------------
 * اعتبار قیمت (تصمیم کارفرما، ۷ مهر ۱۴۰۵)
 *
 * بازار قطعات صنعتی نوسان شدید دارد؛ قیمتی که N روز (پیش‌فرض ۱۰، در
 * تنظیمات) تأیید نشده، دیگر آنلاین پرداخت‌پذیر نیست و به استعلام
 * برمی‌گردد. مرجع زمان، **تاریخ تغییر مقدار قیمت** است — نه تاریخ ویرایش
 * نوشته: اصلاح یک غلط تایپی در توضیحات نباید قیمت کهنه را «تازه» کند.
 * ---------------------------------------------------------------------------
 *
 * @package CraneYadakHeadless
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const CYH_PRICE_UPDATED_META   = '_cyh_price_updated_at';
const CYH_PRICE_CONFIRMED_META = '_cyh_price_confirmed_by';
const CYH_PRICE_TTL_OPTION     = 'cyh_price_ttl_days';
const CYH_PRICE_TTL_DEFAULT    = 10;

/*
 * سقف یک پرداخت درگاه (کارفرما، ۲۴ آذر ۱۴۰۵: «زرین‌پال حداکثر ۱٬۰۰۰٬۰۰۰٬۰۰۰ می‌پذیرد؛ شاید بعداً
 * طرحشان را ارتقا دهند»). ریال، همان واحد amount در درخواست زرین‌پال (currency: IRR).
 *
 * ⚠️ چرا این قاعده: پیش از آن، کالای گران‌تر از سقف «خرید آنلاین» می‌ماند، خریدار تا درگاه می‌رفت و
 * پیام «اتصال به درگاه برقرار نشد» می‌دید — نادرست، و یک سفارش «ناموفق» هم ثبت می‌شد. حالا کالای
 * بالای سقف قیمتش را *نشان می‌دهد* ولی راهش پیش‌فاکتور است (channel = invoice)، و سبدی که جمعش
 * از سقف می‌گذرد پیش از تماس با درگاه متوقف می‌شود (class-checkout.php).
 * مقدار ۰ = بدون سقف (قاعده خاموش). در «تنظیمات ← پرداخت آنلاین» عوض می‌شود.
 */
const CYH_ZP_MAX_OPTION         = 'cyh_zarinpal_max_amount';
const CYH_ZP_MAX_DEFAULT        = 1000000000;
const CYH_INVOICE_NOTE_OPTION   = 'cyh_invoice_only_note';
/* ⚠️ هیچ روش پرداختی (حواله، کارت‌به‌کارت، چک) نام نمی‌برد: کارفرما هنوز نگفته کدام را می‌پذیرد (قاعده‌ی ۲). */
const CYH_INVOICE_NOTE_DEFAULT  = 'خرید این قطعه با پیش‌فاکتور رسمی است؛ مبلغ آن از سقف پرداخت آنلاین درگاه بیشتر است.';

/** سقف یک پرداخت درگاه به ریال؛ ۰ = بدون سقف. نامعتبر/ثبت‌نشده → پیش‌فرض. */
function cyh_zp_max_amount() {
	$raw = get_option( CYH_ZP_MAX_OPTION, CYH_ZP_MAX_DEFAULT );
	$raw = is_string( $raw ) ? trim( cyh_to_latin_digits( $raw ) ) : $raw;
	if ( '' === $raw || null === $raw || ! is_numeric( $raw ) ) {
		return CYH_ZP_MAX_DEFAULT;
	}
	return max( 0, (int) $raw );
}

/** متن زیر قیمت کالای «فقط پیش‌فاکتور» (قاعده‌ی ۱۰: متن در وردپرس). خالی = بی متن. */
function cyh_invoice_only_note() {
	$raw = get_option( CYH_INVOICE_NOTE_OPTION, CYH_INVOICE_NOTE_DEFAULT );
	return trim( (string) ( false === $raw ? CYH_INVOICE_NOTE_DEFAULT : $raw ) );
}

/**
 * ⚠️ ایران از ۱۴۰۱ ساعت تابستانی ندارد؛ منطقه‌ی زمانی ثابت +03:30.
 * تاریخ‌های تخفیف (Y-m-d) به وقت تهران تفسیر می‌شوند، شروع از ۰۰:۰۰ و
 * پایان تا ۲۳:۵۹:۵۹ همان روز — «تا ۱۰ مهر» یعنی خودِ ۱۰ مهر هم. نسخه‌ی
 * قبلی (فقط در TS) پایان را نیمه‌شب UTC آغاز همان روز حساب می‌کرد و
 * تخفیف در روز آخرش عملاً وجود نداشت.
 */
const CYH_TEHRAN_OFFSET = '+03:30';

function cyh_price_ttl_days() {
	$days = (int) get_option( CYH_PRICE_TTL_OPTION, CYH_PRICE_TTL_DEFAULT );
	return max( 1, min( 90, $days ?: CYH_PRICE_TTL_DEFAULT ) );
}

/** عدد مثبت یا null — ورودی ACF ممکن است رشته، عدد، خالی یا null باشد. */
function cyh_price_number( $raw ) {
	if ( is_string( $raw ) ) {
		$raw = trim( cyh_to_latin_digits( $raw ) );
	}
	if ( '' === $raw || null === $raw || ! is_numeric( $raw ) ) {
		return null;
	}
	$n = (float) $raw;
	return $n > 0 ? $n : null;
}

/**
 * «Y-m-d»، «Ymd» یا ISO → ثانیه‌ی یونیکس به وقت تهران.
 * ⚠️ همان الگوی saleBoundary() در src/lib/pricing.ts — get_field اینجا
 * Y-m-d می‌دهد، ولی WPGraphQL ممکن است قالب دیگری به فرانت‌اند بدهد؛ هر دو
 * طرف باید همه را یکسان بفهمند. نامعتبر → null → «بدون محدودیت».
 */
function cyh_price_date_ts( $raw, $end_of_day ) {
	if ( ! preg_match( '/^(\d{4})-?(\d{2})-?(\d{2})/', trim( (string) $raw ), $m ) ) {
		return null;
	}
	$ts = strtotime( "{$m[1]}-{$m[2]}-{$m[3]}" . ( $end_of_day ? 'T23:59:59' : 'T00:00:00' ) . CYH_TEHRAN_OFFSET );
	return false === $ts ? null : $ts;
}

/**
 * وضعیت کامل قیمت یک محصول.
 *
 * @param int      $post_id
 * @param int|null $now     برای آزمون؛ پیش‌فرض time().
 * @return array{
 *   exists: bool, published: bool, name: string, sku: string, slug: string,
 *   buy_mode: string, stock: string, base: float|null, sale: float|null,
 *   effective: float|null, on_sale: bool, updated_at: int|null,
 *   valid_until: int|null, offer: bool, channel: string|null,
 *   payable: bool, reason: string|null
 * }
 *
 * buy_mode: cart (خرید آنلاین) · invoice (قیمت‌دار، فقط پیش‌فاکتور) · rfq (استعلامی، بی قیمت).
 * offer: قیمت جاری و فروشی (قیمت‌دار + موجود + معتبر) — چه آنلاین چه با پیش‌فاکتور.
 * channel: online · invoice · null (بی پیشنهاد). payable = channel online.
 *
 * `reason` وقتی payable نیست: not_found · not_published · rfq · no_price ·
 * not_in_stock · price_expired · invoice_only · over_limit. همین کدها به کاربر
 * پیام توضیحی می‌دهند.
 */
function cyh_product_pricing( $post_id, $now = null ) {
	$now  = null === $now ? time() : (int) $now;
	$post = get_post( $post_id );

	$out = [
		'exists'      => false,
		'published'   => false,
		'name'        => '',
		'sku'         => '',
		// 'original' | 'non_original' | '' (ثبت‌نشده). ثبت‌نشده *حدس زده نمی‌شود*.
		'authenticity' => '',
		'slug'        => '',
		'buy_mode'    => 'rfq',
		'stock'       => 'unknown',
		'base'        => null,
		'sale'        => null,
		'effective'   => null,
		'on_sale'     => false,
		'updated_at'  => null,
		'valid_until' => null,
		'offer'       => false,
		'channel'     => null,
		'payable'     => false,
		'reason'      => 'not_found',
	];

	if ( ! $post || 'product' !== ( $post->post_type ?? '' ) ) {
		return $out;
	}

	$field = static function ( $name ) use ( $post_id ) {
		return cyh_product_field( $post_id, $name );
	};

	$out['exists']    = true;
	$out['published'] = 'publish' === ( $post->post_status ?? '' );
	$out['name']      = (string) ( $post->post_title ?? '' );
	$out['slug']      = (string) ( $post->post_name ?? '' );
	$out['sku']       = trim( (string) $field( 'sku' ) );
	$auth             = (string) $field( 'authenticity' );
	$out['authenticity'] = in_array( $auth, [ 'original', 'non_original' ], true ) ? $auth : '';
	$mode             = (string) $field( 'buy_mode' );
	$out['buy_mode']  = in_array( $mode, [ 'cart', 'invoice' ], true ) ? $mode : 'rfq';
	// ⚠️ صفحه‌ی مشترک چند مدل خودش هرگز قیمت و فروش ندارد (۸ دی ۱۴۰۵). فیلد قیمتش در پنل دیده می‌شد و اگر کسی پرش می‌کرد،
	// «گیرنده‌ی ساگا» بی نام مدل پرداخت‌پذیر می‌شد: قطعه‌ی اشتباه روی جرثقیل. سایت همین را در src/lib/variants.ts می‌بندد.
	if ( 'rfq' !== $out['buy_mode'] && cyh_variant_models( $post_id ) ) {
		$out['buy_mode'] = 'rfq';
	}
	$stock            = (string) $field( 'stock_status' );
	$out['stock']     = in_array( $stock, [ 'in_stock', 'on_order' ], true ) ? $stock : 'unknown';

	$updated = (int) get_post_meta( $post_id, CYH_PRICE_UPDATED_META, true );
	if ( $updated > 0 ) {
		$out['updated_at']  = $updated;
		$out['valid_until'] = $updated + cyh_price_ttl_days() * DAY_IN_SECONDS;
	}

	if ( ! $out['published'] ) {
		$out['reason'] = 'not_published';
		return $out;
	}

	// حالت استعلام هرگز قیمت ندارد — همان قانون computePrice.
	if ( 'rfq' === $out['buy_mode'] ) {
		$out['reason'] = 'rfq';
		return $out;
	}

	$base = cyh_price_number( $field( 'price' ) );
	$sale = cyh_price_number( $field( 'sale_price' ) );
	$out['base'] = $base;
	$out['sale'] = $sale;

	if ( null === $base && null === $sale ) {
		$out['reason'] = 'no_price';
		return $out;
	}

	if ( null === $base ) {
		// بدون قیمت عادی، «تخفیف» معنا ندارد؛ قیمت تخفیف همان قیمت است.
		$out['effective'] = $sale;
	} else {
		$start      = cyh_price_date_ts( $field( 'sale_start' ), false );
		$end        = cyh_price_date_ts( $field( 'sale_end' ), true );
		$sale_valid = null !== $sale && $sale < $base
			&& ( null === $start || $start <= $now )
			&& ( null === $end || $end >= $now );
		$out['effective'] = $sale_valid ? $sale : $base;
		$out['on_sale']   = $sale_valid;
	}

	if ( 'in_stock' !== $out['stock'] ) {
		$out['reason'] = 'not_in_stock';
		return $out;
	}
	// بدون تاریخ = منقضی (پیش‌فرض امن): محصولی که پیش از این قاعده قیمت
	// گرفته، تا اولین تأیید در پنل پرداخت‌پذیر نیست.
	if ( null === $out['valid_until'] || $out['valid_until'] <= $now ) {
		$out['reason'] = 'price_expired';
		return $out;
	}

	// از این‌جا قیمت جاری است: روی صفحه، در JSON-LD و روی پیش‌فاکتور همین عدد.
	// فقط راه پرداخت فرق می‌کند. ⚠️ سقف با قیمت بی مالیات سنجیده می‌شود؛ جمع سبد با مالیات را
	// cyh_rest_checkout_pay جدا و پیش از تماس با درگاه می‌سنجد.
	$out['offer'] = true;
	$max          = cyh_zp_max_amount();
	if ( 'invoice' === $out['buy_mode'] ) {
		$out['channel'] = 'invoice';
		$out['reason']  = 'invoice_only';
		return $out;
	}
	if ( $max > 0 && $out['effective'] > $max ) {
		$out['channel'] = 'invoice';
		$out['reason']  = 'over_limit';
		return $out;
	}

	$out['channel'] = 'online';
	$out['payable'] = true;
	$out['reason']  = null;
	return $out;
}

/**
 * خواندن یک فیلد محصول — یک راه برای همه‌ی فایل‌ها.
 * ⚠️ گارد ACF — همان دلیل class-quote-requests.php: بدون ACF، get_field
 * وجود ندارد و خطای مرگبار یعنی شکست ثبت سفارش. ACF همان متای نوشته را
 * می‌نویسد، پس جایگزین get_post_meta همان مقدار خام را می‌دهد.
 */
function cyh_product_field( $post_id, $name ) {
	return function_exists( 'get_field' ) ? get_field( $name, $post_id ) : get_post_meta( $post_id, $name, true );
}

/** پیام کاربرپسند برای هر reason — همان متنی که هنگام جابه‌جایی به سبد استعلام دیده می‌شود. */
function cyh_pricing_reason_label( $reason ) {
	$labels = [
		'not_found'     => 'این محصول دیگر در سایت نیست.',
		'not_published' => 'این محصول دیگر در سایت نیست.',
		'rfq'           => 'قیمت این قطعه با استعلام اعلام می‌شود.',
		'no_price'      => 'قیمت این قطعه ثبت نشده است.',
		'not_in_stock'  => 'این قطعه در حال حاضر موجود نیست؛ برای زمان تأمین استعلام بگیرید.',
		'price_expired' => 'قیمت این قطعه به‌روز نیست؛ برای قیمت روز استعلام بگیرید.',
		'invoice_only'  => 'این قطعه با پیش‌فاکتور فروخته می‌شود، نه پرداخت آنلاین.',
		'over_limit'    => 'مبلغ این قطعه از سقف پرداخت آنلاین درگاه بیشتر است؛ با پیش‌فاکتور خریداری می‌شود.',
	];
	return $labels[ $reason ] ?? 'این قطعه آنلاین قابل خرید نیست.';
}

/** تاریخ تغییر قیمت را امروز ثبت می‌کند (+ چه کسی). */
function cyh_price_mark_updated( $post_id, $user_id = null ) {
	update_post_meta( $post_id, CYH_PRICE_UPDATED_META, time() );
	update_post_meta( $post_id, CYH_PRICE_CONFIRMED_META, (int) ( null === $user_id ? get_current_user_id() : $user_id ) );
}

/**
 * ACF: وقتی *مقدار* قیمت یا قیمت تخفیف واقعاً عوض می‌شود، تاریخ ثبت شود.
 *
 * ⚠️ مقایسه با مقدار فعلی پایگاه داده (پیش از ذخیره) — نه «هر ذخیره».
 * ذخیره‌ی نوشته با همان قیمت، تاریخ را جلو نمی‌برد.
 * ⚠️ پارامترها پیش‌فرض دارند — دام CLAUDE.md: PHP 8 وگرنه fatal.
 */
function cyh_price_track_change( $value = null, $post_id = 0, $field = [], $original = null ) {
	if ( ! is_numeric( $post_id ) || 'product' !== get_post_type( (int) $post_id ) ) {
		return $value;
	}
	$name = is_array( $field ) ? ( $field['name'] ?? '' ) : '';
	if ( '' === $name ) {
		return $value;
	}
	$old = cyh_price_number( get_post_meta( (int) $post_id, $name, true ) );
	$new = cyh_price_number( $value );
	if ( $old !== $new && null !== $new ) {
		cyh_price_mark_updated( (int) $post_id );
	}
	return $value;
}
add_filter( 'acf/update_value/key=field_cyh_product_price', 'cyh_price_track_change', 10, 4 );
add_filter( 'acf/update_value/key=field_cyh_product_sale_price', 'cyh_price_track_change', 10, 4 );

/* =========================================================================
   گراف‌کیوال — دو فیلد روی CraneProduct
   =========================================================================
   ⚠️ فرانت‌اند این‌ها را در کوئری *اختیاری جدا* می‌خواند، نه در کوئری
   پایه‌ی محصولات (src/lib/wp.ts). دام «isDemo»: فیلد تازه در کوئری پایه
   یعنی تا نصب همین نسخه‌ی افزونه، کل کاتالوگ خالی می‌شود. */
function cyh_register_pricing_graphql() {
	if ( ! function_exists( 'register_graphql_field' ) || ! function_exists( 'register_graphql_object_type' ) ) {
		return;
	}
	$iso = static function ( $ts ) {
		return $ts ? gmdate( 'c', (int) $ts ) : null;
	};
	/*
	 * قاعده‌های پرداخت — فیلد ریشه‌ی جدا (نه داخل craneSiteOptions): افزونه‌ی قدیمی آن را ندارد و
	 * فرانت‌اند با پله‌ی خودش می‌خواندش؛ نبودش نه تماس را می‌برد نه قیمت را (src/lib/wp.ts).
	 * ⚠️ Float نه Int: Int گراف‌کیوال ۳۲ بیتی است (حداکثر ~۲٫۱ میلیارد) و سقف ارتقایافته از آن می‌گذرد.
	 */
	register_graphql_object_type(
		'CranePaymentRules',
		[
			'fields' => [
				'maxOnlineAmount' => [ 'type' => 'Float', 'description' => 'سقف یک پرداخت درگاه (ریال)؛ null = بدون سقف.' ],
				'invoiceNote'     => [ 'type' => 'String', 'description' => 'متن زیر قیمت کالای «فقط پیش‌فاکتور».' ],
			],
		]
	);
	register_graphql_field(
		'RootQuery',
		'cranePaymentRules',
		[
			'type'    => 'CranePaymentRules',
			'resolve' => static function () {
				$max  = cyh_zp_max_amount();
				$note = cyh_invoice_only_note();
				return [
					'maxOnlineAmount' => $max > 0 ? (float) $max : null,
					'invoiceNote'     => '' === $note ? null : $note,
				];
			},
		]
	);
	register_graphql_field(
		'CraneProduct',
		'priceUpdatedAt',
		[
			'type'        => 'String',
			'description' => 'آخرین تغییر یا تأیید مقدار قیمت (ISO 8601) — نه تاریخ ویرایش نوشته.',
			'resolve'     => static function ( $post ) use ( $iso ) {
				return $iso( get_post_meta( $post->ID, CYH_PRICE_UPDATED_META, true ) );
			},
		]
	);
	register_graphql_field(
		'CraneProduct',
		'priceValidUntil',
		[
			'type'        => 'String',
			'description' => 'پایان اعتبار قیمت (ISO 8601). null = بدون تاریخ = منقضی.',
			'resolve'     => static function ( $post ) use ( $iso ) {
				$updated = (int) get_post_meta( $post->ID, CYH_PRICE_UPDATED_META, true );
				return $updated > 0 ? $iso( $updated + cyh_price_ttl_days() * DAY_IN_SECONDS ) : null;
			},
		]
	);
}
add_action( 'graphql_register_types', 'cyh_register_pricing_graphql' );
