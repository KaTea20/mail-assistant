// Dữ liệu email mẫu. Sau này thay bằng dữ liệu thật từ Gmail API / Microsoft Graph.
window.EMAILS = [
  {
    id: 'e1', from: 'Nguyễn Minh Anh', ini: 'MA', tag: 'work', unread: true, att: false, time: '21:40',
    subject: 'Dời lịch họp review sprint sang thứ Năm',
    preview: 'Chào cả nhóm, do khách hàng đổi lịch nên mình dời buổi review…',
    gist: 'họp review sprint dời sang 9:00 thứ Năm',
    sum: ['Buổi review sprint dời từ thứ Tư sang 9:00 thứ Năm.', 'Mỗi người chuẩn bị demo tối đa 10 phút.', 'Cần xác nhận tham dự trước 17:00 thứ Ba.'],
    todo: ['Xác nhận tham dự trước 17:00 thứ Ba', 'Chuẩn bị demo 10 phút'],
    body: 'Chào cả nhóm,\n\nDo khách hàng đổi lịch nên buổi review sprint sẽ dời sang 9:00 sáng thứ Năm tại phòng họp tầng 5.\n\nMỗi bạn chuẩn bị phần demo tối đa 10 phút. Vui lòng xác nhận tham dự trước 17:00 thứ Ba.\n\nCảm ơn,\nMinh Anh',
    reply: 'Chào chị Minh Anh,\n\nEm xác nhận tham dự buổi review lúc 9:00 thứ Năm và sẽ chuẩn bị phần demo 10 phút.\n\nCảm ơn chị!'
  },
  {
    id: 'e2', from: 'Phòng Kế toán', ini: 'KT', tag: 'fin', unread: true, att: true, time: '18:05',
    subject: 'Nhắc hạn nộp hoá đơn công tác tháng 11',
    preview: 'Hạn cuối nộp hoá đơn và chứng từ công tác là ngày 3/12…',
    gist: 'hạn nộp hoá đơn công tác là 3/12',
    sum: ['Hạn cuối nộp hoá đơn công tác tháng 11 là ngày 3/12.', 'Dùng mẫu đề nghị thanh toán đính kèm.', 'Hoá đơn nộp muộn sẽ chuyển sang kỳ sau.'],
    todo: ['Nộp hoá đơn công tác trước 3/12'],
    body: 'Kính gửi anh/chị,\n\nPhòng Kế toán nhắc hạn cuối nộp hoá đơn và chứng từ công tác tháng 11 là ngày 3/12. Vui lòng dùng mẫu đề nghị thanh toán đính kèm.\n\nHồ sơ nộp sau thời hạn sẽ được xử lý vào kỳ tiếp theo.\n\nTrân trọng.',
    reply: 'Chào Phòng Kế toán,\n\nEm đã nhận thông tin và sẽ nộp đủ hoá đơn trước ngày 3/12.\n\nTrân trọng.'
  },
  {
    id: 'e3', from: 'Trần Quốc Bảo', ini: 'QB', tag: 'work', unread: true, att: true, time: '15:22',
    subject: 'Báo giá thiết kế website — bản cập nhật',
    preview: 'Gửi anh bản báo giá đã điều chỉnh theo phạm vi mới…',
    gist: 'gửi báo giá website mới, cần phản hồi trong tuần',
    sum: ['Báo giá đã điều chỉnh theo phạm vi mới (bỏ module blog).', 'Thời gian thực hiện rút còn 6 tuần.', 'Đề nghị phản hồi trong tuần này để giữ lịch.'],
    todo: ['Xem báo giá đính kèm', 'Phản hồi anh Bảo trước thứ Sáu'],
    body: 'Chào anh,\n\nEm gửi bản báo giá đã điều chỉnh theo phạm vi mới, bỏ module blog nên thời gian thực hiện còn 6 tuần.\n\nAnh xem và phản hồi giúp em trong tuần này để bên em giữ lịch đội thiết kế nhé.\n\nBảo',
    reply: 'Chào Bảo,\n\nAnh đã nhận báo giá cập nhật. Anh sẽ xem kỹ và phản hồi trước thứ Sáu.\n\nCảm ơn em.'
  },
  {
    id: 'e4', from: 'Hệ thống CI', ini: 'CI', tag: 'sys', unread: false, att: false, time: '11:02',
    subject: 'Build thất bại trên nhánh main',
    preview: 'Pipeline #482 thất bại ở bước chạy kiểm thử…',
    gist: 'build #482 lỗi ở bước kiểm thử',
    sum: ['Pipeline #482 trên nhánh main thất bại.', 'Lỗi ở bước kiểm thử: 2 test không đạt.', 'Commit gây lỗi được đẩy lúc 10:47.'],
    todo: ['Kiểm tra 2 test lỗi trong pipeline #482'],
    body: 'Pipeline #482 trên nhánh main đã thất bại ở bước chạy kiểm thử.\n\n2 test không đạt. Xem chi tiết log trong trang pipeline.',
    reply: '(Email tự động — không cần trả lời.)'
  },
  {
    id: 'e5', from: 'Lê Thu Hà', ini: 'TH', tag: 'work', unread: false, att: false, time: 'Hôm qua',
    subject: 'Góp ý tài liệu kiểm thử',
    preview: 'Mình đã đọc tài liệu, có vài điểm cần bổ sung…',
    gist: 'góp ý bổ sung tài liệu kiểm thử',
    sum: ['Cần thêm test case cho trường hợp dữ liệu trống.', 'Đề nghị gộp các bước trùng lặp ở phần đăng nhập.', 'Muốn xem lại bản sửa vào đầu tuần sau.'],
    todo: ['Bổ sung test case dữ liệu trống', 'Gửi lại bản sửa cho chị Hà'],
    body: 'Chào bạn,\n\nMình đã đọc tài liệu kiểm thử. Nên thêm test case cho trường hợp dữ liệu trống và gộp các bước trùng lặp ở phần đăng nhập.\n\nBạn gửi lại bản sửa đầu tuần sau nhé.\n\nThu Hà',
    reply: 'Chào chị Hà,\n\nCảm ơn chị đã góp ý. Em sẽ bổ sung test case dữ liệu trống, gộp các bước đăng nhập và gửi lại bản sửa đầu tuần sau.\n\nEm cảm ơn!'
  },
  {
    id: 'e6', from: 'Bản tin Công nghệ', ini: 'BT', tag: 'news', unread: false, att: false, time: 'Hôm qua',
    subject: 'Điểm tin tuần: công cụ AI cho dân văn phòng',
    preview: 'Tổng hợp các công cụ mới giúp xử lý email và lịch…',
    gist: 'bản tin công nghệ hằng tuần',
    sum: ['Bản tin tổng hợp hằng tuần.', 'Không có việc cần làm.'],
    todo: [],
    body: 'Tổng hợp các công cụ mới giúp xử lý email, lịch họp và ghi chú trong tuần qua.',
    reply: '(Bản tin — không cần trả lời.)'
  }
];

window.TAGS = [
  ['all', 'Tất cả'],
  ['work', 'Công việc'],
  ['fin', 'Tài chính'],
  ['sys', 'Hệ thống'],
  ['news', 'Bản tin']
];
