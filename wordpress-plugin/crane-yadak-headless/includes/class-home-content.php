<?php
/**
 * متن‌های صفحه‌ی اصلی و نشان‌های اعتماد — از پنل، نه از کد فرانت‌اند (۲۵ آذر ۱۴۰۵).
 *
 * ---------------------------------------------------------------------------
 * چرا: کارفرما در بازطراحی O42 گفت «وردپرس باید تنها منبع حقیقت بماند؛ هیچ داده‌ی هاردکدی در فرانت‌اند پذیرفته نیست»
 * (قاعده‌ی ۱۰ CLAUDE.md). تیتر و متن بخش‌ها، چهار ابزار، چهار مرحله‌ی خرید، شعار و نشان‌های اعتماد تا آن روز در قالب
 * Astro و `src/data/trust.ts` نوشته شده بودند و کارفرما نمی‌توانست عوضشان کند.
 *
 * شکل کار:
 *   • فیلدها در acf-json/group_cyh_home.json روی همان «تنظیمات کرین یدک» می‌نشینند.
 *   • `cyh_home_seed()` یک‌بار متن‌های فعلی سایت را در فیلدهای *خالی* می‌نویسد تا پنل با همان متن‌ها باز شود. بعد از آن
 *     فقط پنل معتبر است: فیلدی که مدیر خالی کند، خالی می‌ماند و دوباره پر نمی‌شود.
 *   • فرانت‌اند `craneHomeContent` را در زمان build می‌خواند (src/lib/home-content.ts) و هیچ متن جایگزینی ندارد.
 *
 * ⚠️ نام نوع گراف‌کیوال عمداً «CraneHomeTexts» است و گروه ACF در گراف‌کیوال پنهان (show_in_graphql = 0): WPGraphQL for
 * ACF از روی نام گروه نوع می‌سازد و دو نوع هم‌نام کل اسکیما را می‌شکند.
 * ---------------------------------------------------------------------------
 *
 * @package CraneYadakHeadless
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const CYH_HOME_SEEDED = 'cyh_home_seeded';

/** متن‌های آغازین: همان که پیش از این در قالب‌ها بود. فقط یک‌بار در فیلد خالی نوشته می‌شود. */
function cyh_home_initial() {
	return [
		'field_cyh_home_slogan'   => 'بازوی مهندسی شما در تأمین قطعات جرثقیل سقفی',
		'field_cyh_home_tagline'  => 'فروشگاه قطعات جرثقیل سقفی',
		'field_cyh_home_sections' => [
			[ 'key' => 'meta', 'title' => 'قطعات جرثقیل سقفی | تامین تخصصی با تضمین اصالت — کرین یدک', 'lead' => 'تامین تخصصی قطعات جرثقیل سقفی در {categories} دسته و {brands} برند: ریموت کنترل، شین برق‌رسان، موتور گیربکس، ترمز و جاروبک. جستجو با کد فنی و فاکتور رسمی.' ],
			[ 'key' => 'hero', 'title' => 'قطعات یدکی جرثقیل سقفی، با کد فنی درست', 'lead' => 'کد فنی یا عکس پلاک کافی است؛ سازگاری را پیش از پیش‌فاکتور بررسی می‌کنیم.' ],
			[ 'key' => 'tools', 'title' => 'کد قطعه را نمی‌دانید؟', 'lead' => 'لازم نیست کد را بدانید. از پلاک عکس بگیرید و بفرستید، یا یکی از این چهار راه را بروید.' ],
			[ 'key' => 'sets', 'title' => 'کدام ست؟ از تعداد کلید شروع کنید', 'lead' => 'تعداد کلید یعنی تعداد حرکت جرثقیل؛ هر ست فرستنده و گیرنده را با هم دارد. اگر فقط دستک یا فقط گیرنده لازم است، از صفحه‌ی همان مدل بخرید.' ],
			[ 'key' => 'categories', 'title' => 'دسته‌بندی قطعات جرثقیل سقفی', 'lead' => '{categories} دسته قطعه در {groups} گروه فنی — نام قطعه را بزنید یا مستقیم کد فنی را جستجو کنید.' ],
			[ 'key' => 'wear', 'title' => 'قطعات مصرفی و پرتعویض جرثقیل سقفی', 'lead' => 'قطعاتی که بر اساس سایش، حرارت یا خستگی مکانیکی عمر محدود دارند و در برنامه‌ی نگهداری پیشگیرانه دوره‌ای تعویض می‌شوند — همان اقلامی که بهتر است همیشه در انبار موجود باشند.' ],
			[ 'key' => 'advantages', 'title' => 'چرا کرین یدک — مزیت‌های تامین', 'lead' => '' ],
			[ 'key' => 'brands', 'title' => 'برندهای تحت پوشش', 'lead' => 'روی یک جرثقیل معمولاً بدنه، سیستم کنترل و تجهیزات برقی از سه سازنده‌ی متفاوت‌اند.' ],
			[ 'key' => 'process', 'title' => 'از استعلام تا تحویل', 'lead' => 'مسیری که واحد خرید سازمان شما با آن آشناست: از اولین استعلام تا رسیدن قطعه، هر مرحله مستند است — پیش‌فاکتور با اعتبار مشخص، فاکتور رسمی در صورت درخواست، و پیگیری سفارش با کد رهگیری.' ],
			[ 'key' => 'urgent', 'title' => 'جرثقیل خط تولید از کار افتاده؟', 'lead' => 'مستقیم با خط ویژه‌ی تامین تماس بگیرید.' ],
			[ 'key' => 'faq', 'title' => 'پرسش‌های متداول فنی', 'lead' => 'پاسخ را پیدا نکردید؟ مستقیم از کارشناس فنی بپرسید.' ],
		],
		'field_cyh_home_tools'    => [
			[ 'title' => 'قطعه‌یاب', 'body' => 'کد فنی یا مدل را تایپ کنید، یا عکس پلاک را بفرستید.', 'link' => '/part-finder/' ],
			[ 'title' => 'یابنده‌ی خرابی', 'body' => 'کد را نمی‌دانید؟ از {faults} نشانه‌ی خرابی به قطعه برسید.', 'link' => '/fault-finder/' ],
			[ 'title' => 'مقایسه‌ی قطعات', 'body' => 'تا ۴ قطعه‌ی هم‌دسته را کنار هم، مشخصه به مشخصه ببینید.', 'link' => '/compare/' ],
			[ 'title' => 'کاتالوگ و دفترچه', 'body' => 'PDF اصلی سازندگان، به تفکیک برند — دانلود مستقیم.', 'link' => '/catalogs/' ],
		],
		'field_cyh_home_steps'    => [
			[ 'title' => 'استعلام فنی', 'body' => 'کد فنی، عکس پلاک یا فهرست اقلام را بفرستید؛ سازگاری پیش از قیمت‌دهی بررسی می‌شود.' ],
			[ 'title' => 'پیش‌فاکتور رسمی', 'body' => 'قیمت روز و وضعیت تأمین هر قلم در یک پیش‌فاکتور.' ],
			[ 'title' => 'تایید و فاکتور مالیاتی', 'body' => 'پس از تایید و پرداخت، فاکتور رسمی و مالیاتی در صورت درخواست صادر می‌شود.' ],
			[ 'title' => 'ارسال سریع', 'body' => 'ارسال در سریع‌ترین زمان ممکن.' ],
		],
		'field_cyh_home_badges'   => [
			[ 'key' => 'enamad', 'title' => 'نماد اعتماد الکترونیکی', 'description' => 'ثبت‌شده در سامانه‌ی اینماد وزارت صنعت، معدن و تجارت', 'only_original' => 0, 'on_product' => 0 ],
			[ 'key' => 'oem-guarantee', 'title' => 'گارانتی اصالت قطعه', 'description' => 'قطعات دارای برچسب «اصلی» با ضمانت اصالت و گارانتی تعمیر عرضه می‌شوند؛ مدت و شرایط بسته به دسته‌ی کالا متفاوت است', 'only_original' => 1, 'on_product' => 1 ],
			[ 'key' => 'invoice', 'title' => 'فاکتور رسمی و مالیاتی', 'description' => 'صدور فاکتور رسمی برای سازمان‌ها، در صورت درخواست مشتری', 'only_original' => 0, 'on_product' => 1 ],
			[ 'key' => 'secure-payment', 'title' => 'پرداخت امن بانکی', 'description' => 'پرداخت آنلاین از طریق درگاه زرین‌پال', 'only_original' => 0, 'on_product' => 1 ],
		],
	];
}

/** نام ذخیره‌ی هر فیلد (برای خواندن)؛ update_field با *کلید* نوشته می‌شود چون فیلدِ هرگزذخیره‌نشده را ACF با نام نمی‌شناسد. */
const CYH_HOME_NAMES = [
	'field_cyh_home_slogan'   => 'site_slogan',
	'field_cyh_home_tagline'  => 'site_tagline',
	'field_cyh_home_sections' => 'home_sections',
	'field_cyh_home_tools'    => 'home_tools',
	'field_cyh_home_steps'    => 'home_steps',
	'field_cyh_home_badges'   => 'trust_badges',
];

/** یک‌بار برای همیشه: فقط فیلد خالی پر می‌شود؛ نوشته‌ی مدیر هرگز بازنویسی نمی‌شود. */
function cyh_home_seed() {
	if ( get_option( CYH_HOME_SEEDED ) || ! function_exists( 'get_field' ) || ! function_exists( 'update_field' ) ) {
		return;
	}
	foreach ( cyh_home_initial() as $key => $value ) {
		if ( empty( get_field( CYH_HOME_NAMES[ $key ], 'option' ) ) ) {
			update_field( $key, $value, 'option' );
		}
	}
	update_option( CYH_HOME_SEEDED, 1 );
}
add_action( 'admin_init', 'cyh_home_seed' );

/** ردیف‌های یک repeater با زیرفیلدهای متنی تمیز. ردیفی که عنوان ندارد کنار می‌رود. */
function cyh_home_rows( $name, $text_fields ) {
	$out = [];
	$raw = function_exists( 'get_field' ) ? get_field( $name, 'option' ) : null;
	foreach ( is_array( $raw ) ? $raw : [] as $row ) {
		if ( ! is_array( $row ) ) {
			continue;
		}
		$item = [];
		foreach ( $text_fields as $f ) {
			$item[ $f ] = isset( $row[ $f ] ) ? trim( (string) $row[ $f ] ) : '';
		}
		if ( '' === $item['title'] ) {
			continue;
		}
		$item['_row'] = $row;
		$out[]        = $item;
	}
	return $out;
}

/** خروجی گراف‌کیوال. */
function cyh_home_resolve() {
	$badges = array_map(
		static function ( $b ) {
			return [
				'key'          => $b['key'],
				'title'        => $b['title'],
				'description'  => $b['description'],
				'onlyOriginal' => ! empty( $b['_row']['only_original'] ),
				'onProduct'    => ! empty( $b['_row']['on_product'] ),
			];
		},
		cyh_home_rows( 'trust_badges', [ 'key', 'title', 'description' ] )
	);
	return [
		'slogan'   => cyh_option_text( 'site_slogan' ),
		'tagline'  => cyh_option_text( 'site_tagline' ),
		'sections' => cyh_home_rows( 'home_sections', [ 'key', 'title', 'lead' ] ),
		'tools'    => cyh_home_rows( 'home_tools', [ 'title', 'body', 'link' ] ),
		'steps'    => cyh_home_rows( 'home_steps', [ 'title', 'body' ] ),
		'badges'   => $badges,
	];
}

function cyh_register_home_graphql() {
	if ( ! function_exists( 'register_graphql_object_type' ) ) {
		return;
	}
	$text = static function ( $names ) {
		return array_fill_keys( $names, [ 'type' => 'String' ] );
	};
	register_graphql_object_type( 'CraneHomeSection', [ 'description' => 'تیتر و متن یک بخش صفحه‌ی اصلی', 'fields' => $text( [ 'key', 'title', 'lead' ] ) ] );
	register_graphql_object_type( 'CraneHomeTool', [ 'description' => 'یک ابزار صفحه‌ی اصلی', 'fields' => $text( [ 'title', 'body', 'link' ] ) ] );
	register_graphql_object_type( 'CraneHomeStep', [ 'description' => 'یک مرحله‌ی خرید', 'fields' => $text( [ 'title', 'body' ] ) ] );
	register_graphql_object_type(
		'CraneTrustBadge',
		[
			'description' => 'یک نشان اعتماد',
			'fields'      => $text( [ 'key', 'title', 'description' ] ) + [ 'onlyOriginal' => [ 'type' => 'Boolean' ], 'onProduct' => [ 'type' => 'Boolean' ] ],
		]
	);
	register_graphql_object_type(
		'CraneHomeTexts',
		[
			'description' => 'متن‌های صفحه‌ی اصلی و نشان‌های اعتماد',
			'fields'      => $text( [ 'slogan', 'tagline' ] ) + [
				'sections' => [ 'type' => [ 'list_of' => 'CraneHomeSection' ] ],
				'tools'    => [ 'type' => [ 'list_of' => 'CraneHomeTool' ] ],
				'steps'    => [ 'type' => [ 'list_of' => 'CraneHomeStep' ] ],
				'badges'   => [ 'type' => [ 'list_of' => 'CraneTrustBadge' ] ],
			],
		]
	);
	register_graphql_field(
		'RootQuery',
		'craneHomeContent',
		[
			'type'        => 'CraneHomeTexts',
			'description' => 'متن‌های صفحه‌ی اصلی و نشان‌های اعتماد، از «تنظیمات کرین یدک»',
			'resolve'     => static function () {
				return cyh_home_resolve();
			},
		]
	);
}
add_action( 'graphql_register_types', 'cyh_register_home_graphql' );
