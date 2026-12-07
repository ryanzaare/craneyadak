<?php
/**
 * یابنده‌ی قطعه از روی علائم خرابی — داده در وردپرس (۷ آذر ۱۴۰۵، backlog O33)
 * ---------------------------------------------------------------------------
 * ⚠️ چرا (کارفرما، ۶ آذر ۱۴۰۵): «بک‌اند تنها منبع حقیقت است — این قاعده بود؛ هرگز تکرار نشود». یابنده‌ی خرابی با
 * ۲۵ نشانه در src/data/faults.ts (کد فرانت‌اند) ساخته شده بود؛ کارفرما نمی‌توانست نشانه‌ای بیفزاید یا متنی را درست
 * کند. حالا:
 *   • CPT cyh_fault — هر نوشته یک نشانه (عنوان = نشانه). ترتیب داخل گروه = «ترتیب» (menu_order).
 *   • تاکسونومی cyh_fault_group — گروه‌ها (ریموت کنترل، سیم‌بکسل، …)؛ اسلاگ = لنگر صفحه (#remote)، ترتیب با فیلد ACF.
 *   • فیلدهای ACF (acf-json/group_cyh_fault_fields.json): معنی، اقدام، دسته‌ی قطعه، راهنما، منبع (عنوان، نشانی، بند).
 * ⚠️ قاعده‌ی ۲ (هرگز چیزی از خودت نساز): منبع، نشانی و بند فیلد *اجباری*‌اند؛ build هر نشانه‌ی بی منبع یا با دسته‌ی
 * ناموجود را رد می‌کند (src/lib/faults.test.mts).
 * ⚠️ تاکسونومی در object_type خودِ register_taxonomy به CPT وصل است — نه register_taxonomy_for_object_type از جای
 * دیگر (همان دامی که قابلیت پرسش و پاسخ را کشت؛ graphql-contract-guard).
 * ---------------------------------------------------------------------------
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'init', 'cyh_register_faults', 6 );
function cyh_register_faults( $unused = null ) {
	register_post_type(
		'cyh_fault',
		[
			'labels'              => [
				'name'          => 'نشانه‌های خرابی',
				'singular_name' => 'نشانه‌ی خرابی',
				'add_new_item'  => 'افزودن نشانه‌ی خرابی',
				'edit_item'     => 'ویرایش نشانه‌ی خرابی',
				'menu_name'     => 'یابنده‌ی خرابی',
			],
			'public'              => true,
			'publicly_queryable'  => false,
			'show_ui'             => true,
			'show_in_menu'        => true,
			'menu_icon'           => 'dashicons-warning',
			'supports'            => [ 'title', 'page-attributes' ],
			'has_archive'         => false,
			'rewrite'             => false,
			'show_in_rest'        => true,
			'show_in_graphql'     => true,
			'graphql_single_name' => 'craneFault',
			'graphql_plural_name' => 'craneFaults',
		]
	);

	register_taxonomy(
		'cyh_fault_group',
		[ 'cyh_fault' ],
		[
			'labels'              => [
				'name'          => 'گروه‌های خرابی',
				'singular_name' => 'گروه خرابی',
				'add_new_item'  => 'افزودن گروه',
			],
			'public'              => true,
			'publicly_queryable'  => false,
			'hierarchical'        => true, // رابط چک‌باکس در ویرایشگر؛ عملاً تک‌سطحی
			'show_ui'             => true,
			'show_admin_column'   => true,
			'rewrite'             => false,
			'show_in_rest'        => true,
			'show_in_graphql'     => true,
			'graphql_single_name' => 'craneFaultGroup',
			'graphql_plural_name' => 'craneFaultGroups',
		]
	);
}
