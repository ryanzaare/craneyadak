<?php
/**
 * انجمن: گزارش نصب و نظر خریداران.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ این فایل قبلاً «پرسش فنی» را هم داشت. از ۳.۶.۰ ندارد.
 *
 * چرا جدا شد: پرسش فنی باید روی **دسته** هم کار می‌کرد، و دیدگاه وردپرس
 * فقط به *نوشته* می‌چسبد — دسته ترم تاکسونومی است. نتیجه یک دوره‌ی کوتاه
 * دو-سامانه‌ای بود (دیدگاه برای محصول، CPT برای دسته) که کارفرما درست
 * تشخیص داد باید فوراً بسته شود: هزینه‌ی یکی‌کردن وقتی هنوز هیچ پرسش
 * واقعی ثبت نشده، صفر است.
 *
 * حالا هر پرسش فنی — محصول یا دسته — روی CPT `cyh_question` است
 * (`class-questions.php`). کارشناس رسمی از پنل پاسخ می‌دهد و نامش زیر
 * پاسخ می‌آید؛ همان سیگنال E-E-A-T که هدف بود.
 * ---------------------------------------------------------------------------
 *
 * آنچه اینجا ماند، و چرا:
 *
 *   ۱) گزارش نصب — خریدار می‌گوید این قطعه روی چه دستگاهی نصب شده و
 *      چقدر کار کرده. برای خریدار بعدی از هر امتیازی معتبرتر است.
 *   ۲) نظر و امتیاز — پشتیبانی می‌شود اما ستون اصلی نیست. در فروش B2B
 *      صنعتی کسی درباره‌ی یک لنت ترمز نظر احساسی نمی‌نویسد.
 *
 * هر دو **تجربه‌ی یک خریدار از یک محصول مشخص**‌اند: ذاتاً به یک نوشته
 * می‌چسبند و ذاتاً دیدگاه‌اند. تعدیل، ضداسپم و اعلان ایمیلی وردپرس از
 * قبل برایشان ساخته شده و امتحان پس داده.
 *
 * ⚠️ همه‌ی ورودی‌های کاربر پیش‌فرض «در انتظار تایید» هستند.
 * ---------------------------------------------------------------------------
 *
 * @package CraneYadakHeadless
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/* ⚠️ `CYH_CT_QUESTION` حذف شد (۳.۶.۰). پرسش فنی دیگر دیدگاه نیست؛ روی
   CPT `cyh_question` زندگی می‌کند — `class-questions.php`.
   این فایل از این پس فقط «گزارش نصب» و «نظر خریدار» را نگه می‌دارد:
   هر دو تجربه‌ی یک خریدار از یک محصول‌اند و ذاتاً دیدگاه‌اند. */
const CYH_CT_ANSWER   = 'cyh_answer';
const CYH_CT_FITMENT  = 'cyh_fitment';
const CYH_CT_REVIEW   = 'cyh_review';
/* دیدگاه خواننده زیر مقاله‌ی مجله (کارفرما، ۱ دی ۱۴۰۵: منظور از «بازبینی مقاله» نظر خود بازدیدکنندگان بود، نه نقش «بازبین فنی»).
   امتیاز ستاره‌ای ندارد: گوگل برای مقاله ستاره نشان نمی‌دهد. */
const CYH_CT_POST_COMMENT = 'cyh_post_comment';

/* =========================================================================
   ۱) نقش‌های سازمانی
   =========================================================================
   تا پیش از این هیچ نقشی تعریف نشده بود و همه با نقش پیش‌فرض وردپرس کار
   می‌کردند. نتیجه: یا همه ادمین بودند (ریسک امنیتی) یا هیچ‌کس نمی‌توانست
   پاسخ فنی ثبت کند.

   سه نقش، بر اساس کاری که واقعاً در این کسب‌وکار انجام می‌شود:
   ========================================================================= */
function cyh_register_roles() {
	// کارشناس فنی — پاسخ‌گوی پرسش‌های مهندسی. مهم‌ترین نقش برای E-E-A-T:
	// نامش زیر پاسخ‌ها و در اسکیمای Person می‌آید.
	add_role(
		'crane_expert',
		'کارشناس فنی کرین یدک',
		[
			'read'                  => true,
			'edit_posts'            => true,
			'edit_published_posts'  => true,
			'delete_posts'          => false,
			'publish_posts'         => false, // پیش‌نویس می‌نویسد، منتشر نمی‌کند
			'upload_files'          => true,
			'moderate_comments'     => true,  // برای پاسخ به پرسش‌ها
			'cyh_answer_questions'  => true,
		]
	);

	// سردبیر محتوا — متن دسته‌ها و مقالات را می‌نویسد و منتشر می‌کند.
	add_role(
		'crane_editor',
		'سردبیر محتوا',
		[
			'read'                   => true,
			'edit_posts'             => true,
			'edit_others_posts'      => true,
			'edit_published_posts'   => true,
			'publish_posts'          => true,
			'delete_posts'           => true,
			'upload_files'           => true,
			'moderate_comments'      => true,
			'manage_categories'      => true,
		]
	);

	// کارشناس فروش — قیمت و موجودی را به‌روز می‌کند، به محتوا کاری ندارد.
	add_role(
		'crane_sales',
		'کارشناس فروش',
		[
			'read'                 => true,
			'edit_posts'           => true,
			'edit_published_posts' => true,
			'publish_posts'        => false,
			'upload_files'         => false,
		]
	);

	// مدیر کل هم باید بتواند پاسخ فنی ثبت کند.
	$admin = get_role( 'administrator' );
	if ( $admin ) {
		$admin->add_cap( 'cyh_answer_questions' );
	}
}

/* =========================================================================
   ۲) فعال‌کردن دیدگاه روی محصولات
   ========================================================================= */
function cyh_enable_product_comments() {
	add_post_type_support( 'product', 'comments' );
}
add_action( 'init', 'cyh_enable_product_comments', 20 );

/**
 * دیدگاه‌های ما هرگز نباید در فید یا شمارش عمومی وردپرس ظاهر شوند مگر
 * از نوع درست. این تابع نوع دیدگاه را در همان لحظه‌ی درج تثبیت می‌کند.
 */
function cyh_default_comment_pending( $approved, $commentdata ) {
	$ours = [ CYH_CT_FITMENT, CYH_CT_REVIEW, CYH_CT_POST_COMMENT ];
	if ( isset( $commentdata['comment_type'] ) && in_array( $commentdata['comment_type'], $ours, true ) ) {
		return 0; // همیشه در انتظار تایید
	}
	return $approved;
}
add_filter( 'pre_comment_approved', 'cyh_default_comment_pending', 20, 2 );

/* =========================================================================
   ۳) اندپوینت‌های REST
   ========================================================================= */
function cyh_register_community_routes() {
	$common = [
		'methods'             => 'POST',
		'permission_callback' => '__return_true', // عمومی؛ امنیت پایین‌تر اعمال می‌شود
	];

	/* مسیر `/question` اینجا نیست — به `class-questions.php` منتقل شد و حالا
	   هم پرسش دسته و هم پرسش محصول را می‌گیرد. */
	register_rest_route( 'crane-yadak/v1', '/fitment', array_merge( $common, [ 'callback' => 'cyh_rest_submit_fitment' ] ) );
	register_rest_route( 'crane-yadak/v1', '/review', array_merge( $common, [ 'callback' => 'cyh_rest_submit_review' ] ) );
	register_rest_route( 'crane-yadak/v1', '/comment', array_merge( $common, [ 'callback' => 'cyh_rest_submit_post_comment' ] ) );
}
add_action( 'rest_api_init', 'cyh_register_community_routes' );

/**
 * اعتبارسنجی مشترک همه‌ی ارسال‌های کاربر.
 *
 * سه لایه‌ی دفاعی، به همان ترتیبی که در فرم تماس هم استفاده شده:
 *   الف) هانی‌پات — ربات ساده آن را پر می‌کند
 *   ب) محدودیت نرخ بر اساس IP
 *   ج) پاک‌سازی سخت‌گیرانه‌ی همه‌ی فیلدها
 *
 * @param WP_REST_Request $request
 * @param bool $require_post آیا ارسال باید به یک *نوشته* بچسبد؟
 *        پرسشِ دسته به **ترم تاکسونومی** می‌چسبد و نوشته‌ای ندارد؛
 *        `class-questions.php` با `false` صدایش می‌زند و خودش
 *        ترم را اعتبارسنجی می‌کند.
 *
 *        ⚠️ این پارامتر عمداً اضافه شد تا آن فایل مجبور نشود سه لایه‌ی
 *        دفاعی را کپی کند. دو نسخه‌ی اعتبارسنجی یعنی روزی یکی در برابر
 *        یک سوءاستفاده‌ی تازه وصله می‌شود و آن یکی باز می‌ماند.
 */
function cyh_validate_submission( $request, $require_post = true ) {
	// الف) هانی‌پات
	if ( '' !== trim( (string) $request->get_param( 'website' ) ) ) {
		return new WP_Error( 'cyh_spam', 'ارسال نامعتبر.', [ 'status' => 400 ] );
	}

	// ب) محدودیت نرخ — از همان تابع فرم تماس استفاده می‌شود اگر موجود بود.
	$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
	if ( $ip && function_exists( 'cyh_is_rate_limited' ) && cyh_is_rate_limited( $ip ) ) {
		return new WP_Error( 'cyh_rate', 'تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.', [ 'status' => 429 ] );
	}

	$post_id = (int) $request->get_param( 'post_id' );
	if ( $require_post && ( $post_id < 1 || ! get_post( $post_id ) ) ) {
		return new WP_Error( 'cyh_bad_post', 'محصول مورد نظر پیدا نشد.', [ 'status' => 404 ] );
	}

	$name = sanitize_text_field( (string) $request->get_param( 'name' ) );
	$body = sanitize_textarea_field( (string) $request->get_param( 'body' ) );

	if ( mb_strlen( $name ) < 2 ) {
		return new WP_Error( 'cyh_bad_name', 'نام را وارد کنید.', [ 'status' => 400 ] );
	}
	if ( mb_strlen( $body ) < 10 ) {
		return new WP_Error( 'cyh_bad_body', 'متن باید حداقل ۱۰ کاراکتر باشد.', [ 'status' => 400 ] );
	}

	// ایمیل اختیاری است اما اگر داده شد باید معتبر باشد.
	$email = sanitize_email( (string) $request->get_param( 'email' ) );
	if ( '' !== (string) $request->get_param( 'email' ) && ! is_email( $email ) ) {
		return new WP_Error( 'cyh_bad_email', 'ایمیل معتبر نیست.', [ 'status' => 400 ] );
	}

	return [
		'post_id' => $post_id,
		'name'    => $name,
		'email'   => $email,
		'body'    => $body,
		'ip'      => $ip,
	];
}

/** درج دیدگاه با نوع مشخص. */
function cyh_insert_community_comment( $data, $type, $meta = [] ) {
	$comment_id = wp_insert_comment(
		[
			'comment_post_ID'      => $data['post_id'],
			'comment_author'       => $data['name'],
			'comment_author_email' => $data['email'],
			'comment_content'      => $data['body'],
			'comment_type'         => $type,
			'comment_approved'     => 0,
			'comment_author_IP'    => $data['ip'],
		]
	);

	if ( ! $comment_id ) {
		return new WP_Error( 'cyh_insert_failed', 'ثبت انجام نشد. دوباره تلاش کنید.', [ 'status' => 500 ] );
	}

	foreach ( $meta as $key => $value ) {
		if ( '' !== $value ) {
			add_comment_meta( $comment_id, $key, $value );
		}
	}

	return $comment_id;
}

function cyh_rest_submit_fitment( $request ) {
	$data = cyh_validate_submission( $request );
	if ( is_wp_error( $data ) ) {
		return $data;
	}

	// گزارش نصب بدون مدل دستگاه بی‌ارزش است — کل هدفش همین است.
	$model = sanitize_text_field( (string) $request->get_param( 'crane_model' ) );
	if ( mb_strlen( $model ) < 2 ) {
		return new WP_Error( 'cyh_no_model', 'مدل یا برند جرثقیل را وارد کنید.', [ 'status' => 400 ] );
	}

	$result = cyh_insert_community_comment( $data, CYH_CT_FITMENT, [
		'cyh_crane_model'    => $model,
		'cyh_service_months' => (string) max( 0, (int) $request->get_param( 'service_months' ) ),
	] );

	if ( is_wp_error( $result ) ) {
		return $result;
	}

	return rest_ensure_response( [
		'ok'      => true,
		'message' => 'گزارش نصب شما ثبت شد و پس از بررسی منتشر می‌شود. ممنون — این اطلاعات برای خریدار بعدی بسیار ارزشمند است.',
	] );
}

function cyh_rest_submit_review( $request ) {
	$data = cyh_validate_submission( $request );
	if ( is_wp_error( $data ) ) {
		return $data;
	}

	$rating = (int) $request->get_param( 'rating' );
	if ( $rating < 1 || $rating > 5 ) {
		return new WP_Error( 'cyh_bad_rating', 'امتیاز باید بین ۱ تا ۵ باشد.', [ 'status' => 400 ] );
	}

	$result = cyh_insert_community_comment( $data, CYH_CT_REVIEW, [
		'cyh_rating' => (string) $rating,
	] );

	if ( is_wp_error( $result ) ) {
		return $result;
	}

	return rest_ensure_response( [
		'ok'      => true,
		'message' => 'نظر شما ثبت شد و پس از تایید منتشر می‌شود.',
	] );
}

function cyh_rest_submit_post_comment( $request ) {
	$data = cyh_validate_submission( $request );
	if ( is_wp_error( $data ) ) {
		return $data;
	}

	// فقط مقاله‌ی منتشرشده؛ اعتبارسنجی مشترک هر شناسه‌ی نوشته‌ای را می‌پذیرد (درخواست استعلام هم نوشته است).
	$post = get_post( $data['post_id'] );
	if ( 'post' !== $post->post_type || 'publish' !== $post->post_status ) {
		return new WP_Error( 'cyh_bad_post', 'مقاله‌ی مورد نظر پیدا نشد.', [ 'status' => 404 ] );
	}

	$result = cyh_insert_community_comment( $data, CYH_CT_POST_COMMENT );
	if ( is_wp_error( $result ) ) {
		return $result;
	}

	// wp_insert_comment خودش ایمیل «در انتظار تأیید» نمی‌فرستد؛ بی این، کسی خبر دیدگاه تازه را نمی‌گیرد.
	wp_notify_moderator( $result );

	return rest_ensure_response( [
		'ok'      => true,
		'message' => 'دیدگاه شما ثبت شد و پس از تأیید زیر همین مقاله دیده می‌شود.',
	] );
}

/**
 * تأیید، رد یا حذف دیدگاه = سایت از نو ساخته شود.
 *
 * ⚠️ سایت استاتیک است و تأیید دیدگاه `save_post` نمی‌زند؛ پیش از این، نظر تأییدشده‌ی محصول هم تا ویرایش بعدیِ یک
 * نوشته هرگز روی سایت نمی‌آمد و هیچ خطایی دیده نمی‌شد.
 */
function cyh_is_public_comment( $comment = null ) {
	if ( ! $comment ) {
		return false;
	}
	$ours = [ CYH_CT_FITMENT, CYH_CT_REVIEW, CYH_CT_POST_COMMENT ];
	if ( in_array( $comment->comment_type, $ours, true ) ) {
		return true;
	}
	// پاسخ کارکنان زیر یکی از همین‌ها.
	$parent = ! empty( $comment->comment_parent ) ? get_comment( $comment->comment_parent ) : null;
	return $parent && in_array( $parent->comment_type, $ours, true );
}

function cyh_deploy_on_comment_status( $new = '', $old = '', $comment = null ) {
	if ( $new !== $old && ( 'approved' === $new || 'approved' === $old ) && cyh_is_public_comment( $comment ) ) {
		cyh_maybe_schedule_deploy();
	}
}
add_action( 'transition_comment_status', 'cyh_deploy_on_comment_status', 10, 3 );

// پاسخ کارکنان از پنل همان لحظه «تأییدشده» درج می‌شود و تغییر وضعیت ندارد.
function cyh_deploy_on_comment_insert( $id = 0, $comment = null ) {
	if ( $comment && '1' === (string) $comment->comment_approved && cyh_is_public_comment( $comment ) ) {
		cyh_maybe_schedule_deploy();
	}
}
add_action( 'wp_insert_comment', 'cyh_deploy_on_comment_insert', 10, 2 );

function cyh_deploy_on_comment_edit( $id = 0 ) {
	$comment = get_comment( $id );
	if ( $comment && '1' === (string) $comment->comment_approved && cyh_is_public_comment( $comment ) ) {
		cyh_maybe_schedule_deploy();
	}
}
add_action( 'edit_comment', 'cyh_deploy_on_comment_edit' );

/** دیدگاه‌های تأییدشده‌ی یک مقاله با نخستین پاسخ تأییدشده‌ی هرکدام. */
function cyh_post_reader_comments( $post_id = 0 ) {
	$out = [];
	foreach ( get_comments( [ 'post_id' => $post_id, 'status' => 'approve', 'type' => CYH_CT_POST_COMMENT, 'parent' => 0, 'order' => 'ASC' ] ) as $c ) {
		$replies = get_comments( [ 'parent' => $c->comment_ID, 'status' => 'approve', 'number' => 1 ] );
		$reply   = ! empty( $replies ) ? $replies[0] : null;
		$out[]   = [
			'id'           => (int) $c->comment_ID,
			'type'         => $c->comment_type,
			'author'       => $c->comment_author,
			'content'      => $c->comment_content,
			'date'         => $c->comment_date_gmt ?? '',
			'answer'       => $reply ? $reply->comment_content : null,
			'answerAuthor' => $reply ? $reply->comment_author : null,
			'answerDate'   => $reply ? ( $reply->comment_date_gmt ?? '' ) : null,
		];
	}
	return $out;
}

/* =========================================================================
   ۴) نمایش در WPGraphQL
   ========================================================================= */
function cyh_register_community_graphql() {
	if ( ! function_exists( 'register_graphql_field' ) ) {
		return;
	}

	register_graphql_object_type( 'CraneCommunityEntry', [
		'description' => 'یک ورودی کاربر: پرسش، گزارش نصب یا نظر.',
		'fields'      => [
			'id'            => [ 'type' => 'Int' ],
			'type'          => [ 'type' => 'String' ],
			'author'        => [ 'type' => 'String' ],
			'content'       => [ 'type' => 'String' ],
			'date'          => [ 'type' => 'String' ],
			'craneModel'    => [ 'type' => 'String' ],
			'serviceMonths' => [ 'type' => 'Int' ],
			'rating'        => [ 'type' => 'Int' ],
			'answer'        => [ 'type' => 'String' ],
			'answerAuthor'  => [ 'type' => 'String' ],
			'answerDate'    => [ 'type' => 'String' ],
		],
	] );

	// نامش `comments` نیست: WPGraphQL از پیش اتصال `Post.comments` دارد.
	register_graphql_field( 'Post', 'readerComments', [
		'type'        => [ 'list_of' => 'CraneCommunityEntry' ],
		'description' => 'دیدگاه‌های تأییدشده‌ی خوانندگان این مقاله.',
		'resolve'     => function ( $post ) {
			return cyh_post_reader_comments( $post->ID );
		},
	] );

	register_graphql_field( 'CraneProduct', 'community', [
		'type'        => [ 'list_of' => 'CraneCommunityEntry' ],
		'description' => 'گزارش‌های نصب و نظرهای تاییدشده. پرسش فنی روی CraneQuestion است.',
		'resolve'     => function ( $post ) {
			$comments = get_comments( [
				'post_id' => $post->ID,
				'status'  => 'approve',
				'type__in' => [ CYH_CT_FITMENT, CYH_CT_REVIEW ],
				'parent'  => 0,
				'order'   => 'ASC',
			] );

			$out = [];
			foreach ( $comments as $c ) {
				// پاسخ کارشناس = اولین ریپلای تاییدشده.
				$replies = get_comments( [
					'parent' => $c->comment_ID,
					'status' => 'approve',
					'number' => 1,
				] );
				$reply = ! empty( $replies ) ? $replies[0] : null;

				$out[] = [
					'id'            => (int) $c->comment_ID,
					'type'          => $c->comment_type,
					'author'        => $c->comment_author,
					'content'       => $c->comment_content,
					'date'          => $c->comment_date_gmt,
					'craneModel'    => (string) get_comment_meta( $c->comment_ID, 'cyh_crane_model', true ),
					'serviceMonths' => (int) get_comment_meta( $c->comment_ID, 'cyh_service_months', true ),
					'rating'        => (int) get_comment_meta( $c->comment_ID, 'cyh_rating', true ),
					'answer'        => $reply ? $reply->comment_content : null,
					'answerAuthor'  => $reply ? $reply->comment_author : null,
					'answerDate'    => $reply ? $reply->comment_date_gmt : null,
				];
			}

			return $out;
		},
	] );
}
add_action( 'graphql_register_types', 'cyh_register_community_graphql' );

/* =========================================================================
   ۵) پنل مدیریت — ستون نوع و فیلتر
   ========================================================================= */
function cyh_comment_type_column( $columns ) {
	$columns['cyh_type'] = 'نوع';
	return $columns;
}
add_filter( 'manage_edit-comments_columns', 'cyh_comment_type_column' );

function cyh_comment_type_column_content( $column, $comment_id ) {
	if ( 'cyh_type' !== $column ) {
		return;
	}

	$comment = get_comment( $comment_id );
	$labels  = [
		CYH_CT_FITMENT  => [ 'گزارش نصب', '#00a32a' ],
		CYH_CT_REVIEW   => [ 'نظر خریدار', '#dba617' ],
		CYH_CT_POST_COMMENT => [ 'دیدگاه مقاله', '#2271b1' ],
	];

	if ( isset( $labels[ $comment->comment_type ] ) ) {
		list( $label, $color ) = $labels[ $comment->comment_type ];
		printf(
			'<span style="background:%s;color:#fff;padding:2px 8px;border-radius:3px;font-size:11px">%s</span>',
			esc_attr( $color ),
			esc_html( $label )
		);

		$model = get_comment_meta( $comment_id, 'cyh_crane_model', true );
		if ( $model ) {
			printf( '<br><small>دستگاه: %s</small>', esc_html( $model ) );
		}
	} else {
		echo '<small>دیدگاه عادی</small>';
	}
}
add_action( 'manage_comments_custom_column', 'cyh_comment_type_column_content', 10, 2 );

/* =========================================================================
   بستن کامنت بومی وردپرس (ضدربات)
   =========================================================================
   ⚠️ سایت دیدگاه/پرسش را فقط از راه REST خودش می‌گیرد (honeypot + rate limit + نشست).
   فرم بومی وردپرس (`wp-comments-post.php`) هیچ‌جا در سایت استفاده نمی‌شود، ولی از اینترنت مستقیم POST می‌خورد —
   ربات‌ها همین‌جا اسپم می‌ریختند (دو کامیت «formtests.info» ۱۹ مهر ۱۴۰۵). به‌جای افزودن کپچا، کل راه را می‌بندیم:
   کپچای گوگل/Turnstile در ایران بی‌اعتماد است و راهی که لازم نیست، نباید باز بماند.
   پرسش/دیدگاه سایت با `wp_insert_comment` مستقیم ثبت می‌شود و به `comments_open` وابسته نیست. */
add_filter( 'comments_open', '__return_false', 99 );
add_filter( 'pings_open', '__return_false', 99 );

function cyh_block_native_comment_post( $post_id = 0 ) {
	wp_die( 'ارسال دیدگاه از این راه بسته است.', 'بسته', [ 'response' => 403 ] );
}
add_action( 'pre_comment_on_post', 'cyh_block_native_comment_post' );

/** نقطه‌ی REST پیش‌فرض کامنت وردپرس برای عموم بسته می‌شود (REST خود سایت جداست: crane-yadak/v1). */
function cyh_remove_native_comment_routes( $endpoints = [] ) {
	foreach ( array_keys( (array) $endpoints ) as $route ) {
		if ( 0 === strpos( (string) $route, '/wp/v2/comments' ) ) {
			unset( $endpoints[ $route ] );
		}
	}
	return $endpoints;
}
add_filter( 'rest_endpoints', 'cyh_remove_native_comment_routes' );
