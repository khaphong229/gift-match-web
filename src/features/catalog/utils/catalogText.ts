/**
 * Bộ từ điển tiếng Việt tập trung cho phân hệ Catalog, Daily Discovery & Admin Catalog (SVC-2).
 */

export const CATALOG_TEXT = {
  CatalogPage: {
    meta_title: 'Kho quà tặng ý nghĩa',
    meta_description:
      'Tìm kiếm và lọc hàng trăm món quà tặng kèm thông điệp ý nghĩa theo ngân sách, sàn TMĐT và đối tượng người nhận.',
  },
  ProductDetailPage: {
    meta_title: 'Chi tiết món quà',
    meta_description:
      'Xem thông điệp ý nghĩa, giá bán và liên kết mua quà chính hãng trên các sàn thương mại điện tử.',
  },
  Catalog: {
    hero_badge: 'Kho quà chuẩn văn hoá Việt',
    hero_title: 'Kho quà tặng đầy ý nghĩa',
    hero_subtitle:
      'Lọc nhanh theo ngân sách, thông điệp muốn gửi gắm, sở thích người nhận và sàn thương mại điện tử.',
    cta_discover: 'Khám phá hôm nay',
    cta_ai_matching: 'Nhờ GiGi gợi ý quà',
    filter_section_aria: 'Bộ lọc kho quà tặng',
    search_placeholder: 'Tìm theo tên quà, mã SKU hoặc thông điệp ý nghĩa...',
    clear_search_aria: 'Xóa từ khóa tìm kiếm',
    search_button: 'Tìm kiếm',
    tag_filter_aria: 'Lọc theo thẻ phân loại',
    tag_all: 'Tất cả thẻ',
    sort_aria: 'Sắp xếp sản phẩm',
    sort_popular: 'Phổ biến nhất',
    sort_price_asc: 'Giá thấp đến cao',
    sort_price_desc: 'Giá cao đến thấp',
    sort_rating: 'Đánh giá cao nhất',
    sort_newest: 'Mới cập nhật',
    reset_filters: 'Xóa lọc ({count})',
    budget_label: 'Ngân sách:',
    budget_all: 'Tất cả',
    budget_under_100k: 'Dưới 100K',
    budget_under_300k: 'Dưới 300K',
    budget_under_500k: 'Dưới 500K',
    budget_under_1m: 'Dưới 1 triệu',
    budget_1m_to_3m: '1 – 3 triệu',
    budget_over_3m: 'Trên 3 triệu',
    merchant_all: 'Mọi sàn',
    merchant_shopee: 'Shopee',
    merchant_tiki: 'Tiki',
    merchant_tiktok: 'TikTok Shop',
    merchant_lazada: 'Lazada',
    merchant_website: 'Website hãng',
    meaning_all: 'Tất cả ý nghĩa',
    result_count: '{count} món quà phù hợp',
    load_error_title: 'Không thể tải kho quà tặng',
    empty_title: 'Chưa tìm thấy món quà khớp bộ lọc',
    empty_description:
      'Bạn thử nới rộng ngân sách, xóa bớt bộ lọc hoặc để GiGi gợi ý riêng theo hồ sơ người nhận nhé.',
    empty_reset_button: 'Xóa toàn bộ bộ lọc',
    empty_ai_button: 'Gợi ý cùng GiGi AI',
    wishlist_saved_success: 'Đã lưu món quà vào Danh sách ước của bạn.',
    wishlist_already_saved: 'Món quà này đã nằm trong Danh sách ước của bạn.',
    wishlist_save_error: 'Không thể lưu vào Danh sách ước lúc này.',
    wishlist_removed_success: 'Đã bỏ món quà khỏi Danh sách ước.',
    wishlist_remove_error: 'Không thể bỏ khỏi Danh sách ước lúc này.',
    breadcrumb_catalog: 'Kho quà tặng',
    back_to_catalog: 'Quay lại Kho quà tặng',
    detail_not_found_title: 'Không tìm thấy món quà này',
    detail_not_found_desc: 'Sản phẩm có thể đã bị ẩn hoặc đường dẫn không còn hợp lệ.',
    detail_out_of_stock_badge: 'TẠM HẾT HÀNG',
    detail_out_of_stock_title: 'Sản phẩm tạm hết hàng trên sàn đối tác',
    detail_out_of_stock_desc:
      'Bản ghi vẫn được giữ để bảo toàn Danh sách ước của bạn. Tham khảo 4 lựa chọn thay thế còn hàng bên dưới.',
    detail_out_of_stock_btn: 'Tạm hết hàng',
    detail_meaning_heading: 'Thông điệp & Ý nghĩa món quà',
    detail_description_title: 'Thông tin chi tiết sản phẩm',
    detail_description_fallback:
      'Món quà được đội ngũ GiftMatch tuyển chọn kỹ lưỡng từ gian hàng uy tín, phù hợp gửi tặng nhiều dịp đặc biệt.',
    detail_click_count: '{count} lượt mở mua',
    detail_wishlist_recipient_label: 'Lưu nhanh vào Danh sách ước cho người thân:',
    detail_wishlist_btn: 'Lưu vào Wishlist',
    detail_wishlist_saved_btn: 'Đã lưu Wishlist',
    detail_buy_cta: 'Mở link mua trên {merchant}',
    detail_opening_affiliate: 'Đang chuyển sang sàn...',
    detail_affiliate_opened: 'Đã mở trang mua hàng chính hãng trên {merchant}.',
    detail_affiliate_error: 'Không thể mở liên kết mua hàng lúc này.',
    detail_unsafe_url: 'Đường dẫn mua hàng không đáp ứng chuẩn bảo mật https://.',
    detail_ask_gigi_cta: 'Nhờ GiGi chấm điểm độ hợp với người nhận',
    detail_affiliate_disclaimer:
      'Giá và tình trạng tồn kho được đồng bộ từ đối tác thương mại điện tử qua liên kết bảo mật https://.',
    detail_alternatives_title: '4 món quà thay thế còn hàng tương đồng',
    detail_alternatives_subtitle:
      'Cùng thông điệp ý nghĩa và tầm giá để bạn chọn ngay không gián đoạn.',
    detail_related_title: 'Gợi ý tương tự bạn có thể thích',
    detail_related_subtitle: 'Những món quà mang cùng thông điệp đang được yêu thích.',
    view_all_products: 'Xem tất cả kho quà',
  },
  AdminCatalog: {
    workspace_title: 'Quản trị Kho Sản phẩm, Discovery & Affiliate',
    workspace_subtitle:
      'Quản lý toàn bộ sản phẩm, nạp CSV 2 bước, từ điển Tag/Ý nghĩa, thứ tự Feed trang chủ và đối soát click Affiliate.',
    refresh_button: 'Làm mới dữ liệu',
    refreshing_label: 'Đang đồng bộ...',
    subnav_aria: 'Điều hướng quản trị Catalog',
    tab_products: 'Kho sản phẩm',
    tab_import: 'Import CSV',
    tab_taxonomy: 'Tag & Ý nghĩa',
    tab_feed: 'Feed Trang chủ',
    tab_affiliate: 'Thống kê Affiliate',
    workspace_load_error: 'Không thể tải dữ liệu quản trị Catalog.',
    workspace_action_error: 'Thao tác cập nhật không thành công.',
    loading_label: 'Đang tải dữ liệu...',
    products_search_placeholder: 'Tìm theo tên sản phẩm, mã SKU hoặc sàn...',
    status_all: 'Tất cả',
    add_product_button: 'Thêm sản phẩm mới',
    col_product: 'Sản phẩm',
    col_sku: 'Mã SKU',
    col_merchant: 'Sàn TMĐT',
    col_price: 'Giá bán',
    col_clicks: 'Click mua',
    col_status: 'Trạng thái',
    col_actions: 'Thao tác',
    products_empty: 'Chưa có sản phẩm nào khớp điều kiện lọc.',
    edit_action: 'Chỉnh sửa',
    delete_action: 'Xóa',
    confirm_delete_button: 'Xác nhận xóa',
    drawer_new_badge: 'Tạo sản phẩm mới',
    drawer_edit_title: 'Chỉnh sửa sản phẩm trong Catalog',
    drawer_create_title: 'Thêm sản phẩm mới vào Catalog',
    drawer_close_aria: 'Đóng biểu mẫu sản phẩm',
    drawer_validation_error: 'Dữ liệu sản phẩm chưa hợp lệ.',
    drawer_submit_error: 'Không thể lưu sản phẩm.',
    drawer_preview_default_title: 'Tên sản phẩm xem trước',
    drawer_live_preview_title: 'Xem trước thẻ sản phẩm',
    drawer_checklist_title: 'Kiểm tra thông tin sản phẩm:',
    drawer_rule_price: 'Giá bán là số nguyên dương hợp lệ',
    drawer_rule_https: 'Liên kết Affiliate dùng chuẩn https://',
    drawer_rule_meaning: 'Có thông điệp ý nghĩa món quà (1–300 ký tự)',
    field_sku: 'Mã SKU',
    field_merchant: 'Sàn TMĐT',
    field_name: 'Tên sản phẩm',
    field_name_placeholder: 'VD: Hộp quà Trà Thảo Mộc Đông Trùng Hạ Thảo',
    field_price: 'Giá bán (VND)',
    field_original_price: 'Giá gốc (VND)',
    field_affiliate_url: 'Đường dẫn Affiliate (https://)',
    field_thumbnail_url: 'Đường dẫn ảnh đại diện (https://)',
    field_meaning_text: 'Thông điệp ý nghĩa món quà',
    field_meaning_placeholder: 'VD: Chúc người nhận luôn bình an, khỏe mạnh và thư thái',
    field_status: 'Trạng thái hiển thị',
    field_meanings_select: 'Nhóm Ý nghĩa món quà',
    field_tags_select: 'Thẻ phân loại (Tags)',
    field_description: 'Mô tả chi tiết',
    cancel_button: 'Hủy',
    saving_button: 'Đang lưu...',
    save_changes_button: 'Lưu thay đổi',
    create_product_button: 'Tạo sản phẩm',
    notice_product_created: 'Đã tạo thành công sản phẩm {sku}.',
    notice_product_updated: 'Đã cập nhật sản phẩm {sku}.',
    notice_status_updated: 'Đã chuyển trạng thái {sku} sang {status}.',
    notice_product_deleted: 'Đã ẩn sản phẩm {sku} khỏi danh mục.',
    notice_taxonomy_saved: 'Đã lưu danh mục Tag / Ý nghĩa thành công.',
    notice_feed_saved: 'Đã cập nhật cấu hình Feed Trang chủ.',
    csv_title: 'Import Sản phẩm hàng loạt từ CSV (2 bước an toàn)',
    csv_subtitle:
      'Tối đa 200 dòng mỗi lần tải lên. Hệ thống kiểm tra dữ liệu trước khi lưu chính thức vào kho sản phẩm.',
    csv_upload_button: 'Tải file .csv',
    csv_load_sample: 'Nạp CSV mẫu',
    csv_textarea_placeholder:
      'Dán nội dung CSV có tiêu đề: sku,name,price,originalPrice,thumbnailUrl,affiliateUrl,merchantSource,customMeaningText,tagSlugs,meaningSlugs',
    csv_empty_error: 'Vui lòng nhập hoặc tải nội dung file CSV.',
    csv_preview_error: 'Kiểm tra CSV thất bại.',
    csv_commit_error: 'Không thể import dữ liệu CSV.',
    csv_preview_button: 'Bước 1: Kiểm tra dữ liệu',
    csv_commit_button: 'Bước 2: Xác nhận Import vào kho',
    csv_preview_ready: 'Hợp lệ {count} dòng sản phẩm — sẵn sàng lưu vào cơ sở dữ liệu.',
    csv_commit_success: 'Đã import thành công {count} sản phẩm mới vào Catalog.',
    taxonomy_tags_title: 'Quản lý Thẻ phân loại (Tags)',
    taxonomy_tags_subtitle: 'Phục vụ bộ lọc tìm kiếm và hệ thống gợi ý quà tặng.',
    taxonomy_tag_placeholder: 'Tên Tag mới (VD: Đồ gốm thủ công)',
    taxonomy_meanings_title: 'Từ điển Ý nghĩa món quà',
    taxonomy_meanings_subtitle:
      'Gắn thông điệp cảm xúc cho từng sản phẩm và chủ đề quà tặng mỗi ngày.',
    taxonomy_meaning_name_placeholder: 'Tên ý nghĩa (VD: Tri ân & Kính trọng)',
    taxonomy_meaning_desc_placeholder: 'Mô tả chi tiết ý nghĩa món quà...',
    taxonomy_meaning_quote_placeholder: 'Câu chúc mặc định gợi ý...',
    taxonomy_validation_error: 'Thông tin danh mục chưa hợp lệ.',
    taxonomy_save_error: 'Không thể lưu danh mục.',
    add_button: 'Thêm',
    feed_create_title: 'Tạo bộ sưu tập Trang chủ',
    feed_create_subtitle: 'Điều phối các bộ sưu tập quà tặng hiển thị trên Trang chủ.',
    feed_title_placeholder: 'Tiêu đề bộ sưu tập (VD: Quà tinh tế dưới 300K)',
    feed_meaning_optional: 'Gắn ý nghĩa (tùy chọn)',
    feed_max_price_placeholder: 'Trần giá (VD: 300000)',
    feed_subtitle_placeholder: 'Mô tả ngắn cho bộ sưu tập...',
    feed_add_button: 'Tạo bộ sưu tập',
    feed_validation_error: 'Thông tin bộ sưu tập chưa hợp lệ.',
    feed_save_error: 'Không thể lưu bộ sưu tập.',
    feed_items_count: 'Đang hiển thị {count} sản phẩm',
    affiliate_empty: 'Chưa có dữ liệu thống kê Affiliate.',
    kpi_total_products: 'Tổng sản phẩm Catalog',
    kpi_active_products: 'Đang hiển thị',
    kpi_total_clicks: 'Tổng lượt click Affiliate',
    kpi_clicks_7d: 'Click trong 7 ngày gần nhất',
    affiliate_by_merchant: 'Phân bổ lượt click theo Sàn TMĐT',
    affiliate_by_source: 'Phân bổ theo Màn hình nguồn',
    affiliate_source_empty: 'Chưa ghi nhận lượt click mới có màn hình nguồn.',
    affiliate_top_products: 'Top Sản phẩm được mở link mua nhiều nhất',
    affiliate_sync_title: 'Kết nối dữ liệu Affiliate qua API',
    affiliate_sync_desc:
      'Đồng bộ danh mục sản phẩm, giá bán và liên kết mua hàng từ Shopee, Tiki, TikTok Shop hoặc Lazada (hỗ trợ xem trước dữ liệu trước khi lưu).',
    affiliate_sync_provider_label: 'Nguồn đối tác Affiliate',
    affiliate_sync_url_label:
      'Đường dẫn nguồn dữ liệu (https:// — để trống nếu dùng nguồn mặc định)',
    affiliate_sync_url_placeholder: 'https://partner.shopee.vn/affiliate/v1/gifts.json',
    affiliate_sync_dry_run_btn: 'Xem trước dữ liệu',
    affiliate_sync_commit_btn: 'Đồng bộ qua API',
    affiliate_sync_error: 'Không thể đồng bộ dữ liệu từ nguồn Affiliate API.',
    affiliate_sync_preview_result:
      'Xem trước {merchant}: dự kiến tạo mới {created} và cập nhật {updated} sản phẩm.',
    affiliate_sync_commit_result:
      'Đã đồng bộ thành công {merchant}: tạo mới {created} và cập nhật {updated} sản phẩm vào Catalog.',
    dashboard_live_title: 'Tổng quan hiệu quả Affiliate',
    dashboard_live_summary:
      '{products} sản phẩm đang bán · {clicks} tổng lượt mở mua · {clicks7d} lượt trong 7 ngày',
    dashboard_open_catalog_admin: 'Xem thống kê chi tiết',
  },
} as const;

type CatalogNamespace = keyof typeof CATALOG_TEXT;

/**
 * Tạo hàm tra cứu chuỗi tiếng Việt có hỗ trợ nội suy tham số `{key}` cho một namespace.
 *
 * @param namespace - Tên phân hệ trong CATALOG_TEXT.
 * @returns Hàm tra cứu chuỗi theo key tĩnh.
 */
export const createCatalogTranslator = <N extends CatalogNamespace>(namespace: N) => {
  const dictionary: Record<string, string> = CATALOG_TEXT[namespace];
  return (
    key: keyof (typeof CATALOG_TEXT)[N] & string,
    params?: Record<string, string | number>,
  ): string => {
    let result = dictionary[key] ?? key;
    if (params) {
      for (const [paramKey, paramValue] of Object.entries(params)) {
        result = result.replaceAll(`{${paramKey}}`, String(paramValue));
      }
    }
    return result;
  };
};
