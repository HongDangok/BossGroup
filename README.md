# webapp-boctach

Dự án bóc tách vật tư, báo giá và quản lý sản xuất cửa nhôm/kính.

Xem [Kế hoạch tổng thể](docs/KE_HOACH_TONG_THE.md) để biết kiến trúc và quy ước phát triển.

tối ưu gộp theo mã profile trên cây 6000 (thực dụng 5970mm), hao phí 5mm/lần cắt, đoạn dư >10mm tính là tái sử dụng. Với ví dụ của bạn: 8×1862,5 + 8×972,5 gộp được 4 cây (2×1862,5 + 2×972,5 mỗi cây = 5.690mm ≤ 5.970mm, dư 280mm/cây) — và 4 cây là tối ưu thật (tổng cần 22.760mm / 5.970 = 3,81 ⇒ tối thiểu 4 cây)