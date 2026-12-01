# Milestones

> Bản gốc 05/11/2026 (AI Dev Manager, task #28). **Rà soát lại 01/12/2026** (v2.48) bằng cách đối chiếu code, git và docs:
> các dòng đổi trạng thái có ghi lý do ở mục "Nhật ký rà soát" cuối file; thêm M12 (đã làm sau 05/11) và M13 (chờ quyết định).
> Trạng thái: DONE · IN_PROGRESS (đang có người làm) · TODO (chưa ai làm) · BLOCKED (chờ thiết bị thật / quyết định của chủ dự án).

## M0 – MVP chạy được: đánh đúng nốt qua micro thì khuông nhạc tự chuyển nốt

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M0-T01 | Khởi tạo project React, TypeScript và Vite với lệnh test và build | — | P0 | DONE | Chạy được npm test; Chạy được npm run typecheck; npm run build tạo ra thư mục dist |
| M0-T02 | Thu âm từ micro qua AudioWorklet và giải phóng micro đúng cách | M0-T01 | P0 | DONE | Từ chối quyền micro thì báo lỗi rõ ràng; Ẩn trang thì tự tắt micro và hiện nút bật lại |
| M0-T03 | Nhận diện cao độ nốt đơn bằng thuật toán YIN | M0-T02 | P0 | DONE | PitchDetector.test.ts đạt với tín hiệu tổng hợp giống piano |
| M0-T04 | Nhận nốt từ khung cao độ, chống âm ngân và hoạ âm | M0-T03 | P0 | DONE | NoteRecognizer.test.ts đạt với chuỗi khung mô phỏng; Giữ một nốt ngân không phát thêm noteOn |
| M0-T05 | Máy trạng thái Wait Mode chỉ chuyển nốt khi đánh đúng | M0-T01 | P0 | DONE | PracticeEngine.test.ts đạt; Mỗi sự kiện tiến tối đa 1 nốt; E2E micro giả gam Đô trưởng tự chuyển nốt |
| M0-T06 | Vẽ khuông nhạc bằng VexFlow và tự cuộn theo tiến độ | M0-T01 | P0 | DONE | E2E vẽ đúng số nốt và khoá Fa cho bài tay trái; E2E khuông tự cuộn theo tiến độ |
| M0-T07 | Thư viện bài với ký hiệu gọn và kiểm tra dữ liệu bài | M0-T06 | P0 | DONE | lessons.test.ts đạt: mọi ô nhịp đủ phách và nốt trong tầm MIDI 36–84; E2E thư viện hiện đủ nhóm bài |
| M0-T08 | Demo mode bằng bàn phím ảo và bàn phím máy tính | M0-T05 | P1 | DONE | E2E đúng thì chuyển nốt, sai thì giữ nguyên; keyMapping.test.ts đạt |
| M0-T09 | Lưu tiến độ luyện tập vào IndexedDB, có fallback bộ nhớ | M0-T05 | P0 | DONE | ProgressStorage.test.ts đạt; E2E hoàn thành bài thì tiến độ hiện trên thư viện |
| M0-T10 | Đóng gói PWA có service worker và nút tải lại cứng | M0-T01 | P1 | DONE | npm run build sinh service worker; E2E nút tải lại gỡ service worker, xoá cache và tải lại trang |
| M0-T11 | Workflow build và deploy lên GitHub Pages khi push vào main | M0-T01 | P1 | DONE | deploy.yml chạy npm test và build với BASE_PATH theo tên repo; deploy.yml có bước deploy-pages |
| M0-T12 | Lệnh phát hành tăng file VERSION và gắn tag | M0-T01 | P2 | DONE | version.test.ts đạt; npm run release hỗ trợ --dry-run và --no-git; E2E dòng phiên bản hiện ở cuối mọi màn hình |

## M1 – Nhận diện micro tin cậy hơn trên đàn thật và đủ các chế độ luyện tập

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M1-T01 | Nhận nốt gõ đè âm ngân khi đạp pedal bằng phần phổ mới | M0-T04 | P0 | DONE | AttackAnalyzer.test.ts đạt; NoteRecognizer.pedal.test.ts đạt; Beating của âm ngân không tạo onset giả |
| M1-T02 | Mở rộng nhận diện micro lên quãng cao tới C8 | M0-T04 | P1 | DONE | Unit test nhận diện nốt cao đạt; Nốt cao không bị nhận xuống quãng 8 dưới |
| M1-T03 | Tự căn chỉnh micro: đo im lặng, nghe nốt đo và đề xuất cài đặt | M0-T04 | P1 | DONE | AutoCalibrator.test.ts đạt; E2E đo im lặng rồi hiện nốt cần đánh |
| M1-T04 | Bài kiểm tra theo nhịp sau khi căn chỉnh micro | M1-T03 | P2 | DONE | CalibrationCheck.test.ts đạt; E2E khuông chờ nốt và ghi lại máy nghe đúng hoặc sai |
| M1-T05 | Phát hiện micro câm và tự thử lại ở chế độ dự phòng | M0-T02 | P1 | DONE | SignalWatchdog.test.ts đạt; E2E micro câm khi tắt echoCancellation thì chuyển dự phòng và nghe được nốt |
| M1-T06 | Chế độ Đếm nốt: sai vẫn đi tiếp và ghi nốt sai | M0-T05 | P1 | DONE | E2E mỗi nốt nghe thấy đi một nốt; E2E nốt sai tô đỏ |
| M1-T07 | Chế độ chạy theo nhịp với đồng hồ tự chạy, không xét cao độ | M0-T05 | P1 | DONE | TempoFollower.test.ts đạt; E2E khuông tự chạy và đánh nốt nào cũng được tính |
| M1-T08 | Vẽ hoá biểu đầu khuông và dấu hoá trong ô nhịp | M0-T06 | P1 | DONE | keySignature.test.ts đạt; E2E cấp 4 hiện hoá biểu trên khuông |
| M1-T09 | Bài hai tay trên khuông đôi, nhắc tay và ngón theo từng nốt | M0-T06 | P1 | DONE | E2E bài hai tay hiện khuông đôi; E2E nhắc đúng tay và ngón từng nốt |
| M1-T10 | Thống kê từng nốt trong phiên luyện tập | M0-T05 | P2 | DONE | NoteStats.test.ts đạt: có tốc độ đọc nốt, đúng sai và nốt nhầm |
| M1-T11 | Hồ sơ người học, đánh giá năng lực và gợi ý bài | M0-T09 | P1 | DONE | LearnerProfile.test.ts, assessment.test.ts, recommend.test.ts đạt; E2E gợi ý theo tuổi và tiến độ riêng từng hồ sơ |
| M1-T12 | Xuất ảnh khuông nhạc từ thư viện | M0-T07 | P3 | DONE | E2E xuất ảnh khuông nhạc từ thư viện đạt |
| M1-T13 | Nút nổi bật tắt micro, hiện nốt đang nghe | M0-T02 | P2 | DONE | E2E nút luôn hiển thị và bật tắt được micro; Tắt được trong Cài đặt |

## M2 – Giáo trình 6 cấp học được từ đầu tới cuối, có chấm điểm và lưu tiến độ

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M2-T01 | Schema giáo trình và bộ kiểm tra dữ liệu toàn giáo trình | M0-T07 | P0 | DONE | curriculum.test.ts đạt: đủ phách, tầm micro, tiên quyết và đáp án |
| M2-T02 | Lesson Player chạy một buổi: giới thiệu, bài tập, kết quả | M2-T01 | P0 | DONE | E2E buổi 1 đi hết các bước; E2E Quay lại và Tiếp đi qua mọi bước |
| M2-T03 | Chấm điểm theo rubric, gợi ý mở khoá và lưu tiến độ theo hồ sơ | M2-T02 | P0 | DONE | scoring.test.ts và flow.test.ts đạt; E2E tiến độ còn sau khi tải lại; E2E buổi chưa đủ điều kiện vẫn mở được |
| M2-T04 | Nội dung cấp 1 gồm 20 buổi | M2-T02 | P0 | DONE | E2E Curriculum Browser có 6 cấp và cấp 1 có 20 buổi; E2E buổi 3 chơi C–D–E ở Wait Mode |
| M2-T05 | Nội dung cấp 2 "Mở rộng tầm tay" gồm 20 buổi | M2-T04 | P1 | DONE | E2E cấp 2 có 20 buổi; E2E nhịp 3/4 đếm vào 3 phách |
| M2-T06 | Nội dung cấp 3 "Móc đơn và chấm dôi" gồm 20 buổi | M2-T05 | P1 | DONE | E2E cấp 3 có 20 buổi; E2E buổi móc đơn có trò Đèn giao thông với toa nửa phách |
| M2-T07 | Nội dung cấp 4 "Dấu thăng, dấu giáng" gồm 20 buổi | M2-T06, M1-T08 | P1 | DONE | E2E hiện hoá biểu trên khuông; E2E gọi tên nốt giáng |
| M2-T08 | Nội dung cấp 5 "Hai tay cùng lúc" gồm 20 buổi | M2-T07, M1-T09 | P1 | DONE | E2E hướng dẫn cả hai tay; E2E bàn phím ảo phải đúng cả hai tay mới sang nốt |
| M2-T09 | Nội dung cấp 6 "Biểu diễn" với sắc thái mạnh nhẹ | M2-T08 | P1 | DONE | dynamics.test.ts đạt; E2E hiện dấu f và p trên khuông; E2E bàn phím không có lực gõ thì tiêu chí "Mạnh – nhẹ" là không đo |
| M2-T10 | Chấm bài Biểu diễn và Tiết tấu theo đồng hồ nhịp cố định | M2-T02 | P1 | DONE | PerformanceTracker.test.ts đạt; E2E metronome đếm vào rồi chấm thời điểm gõ phím |
| M2-T11 | Luyện tập sau buổi tự sinh từ bài yếu và ôn cộng dồn | M2-T03 | P1 | DONE | review.test.ts đạt; E2E học xong buổi 1 thì Luyện tập buổi 2 có bài ôn lại buổi 1 |
| M2-T12 | Ký hiệu pedal vang trên khuông và chấm pedal qua đàn MIDI | M2-T10 | P2 | DONE | pedal.test.ts đạt; E2E có ký hiệu Ped.; E2E không có đàn MIDI thì tiêu chí pedal là không đo |
| M2-T13 | Giao diện Kids và Adult dùng chung một engine | M2-T02 | P2 | DONE | uiMode.test.ts đạt; E2E Kids Mode đổi lời giới thiệu |
| M2-T14 | Giáo trình bổ sung "Làm quen từng nốt" đủ 7 nốt từ một khuôn chung | M2-T02 | P1 | DONE | supplement.test.ts đạt: mọi nốt cùng một khuôn; E2E nốt Đô và nốt Sol đi hết giới thiệu, câu đố và luyện phím |

## M3 – Trò chơi luyện nốt chơi được bằng mọi nguồn nốt và có lưu kỷ lục

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M3-T01 | Trò chơi sau buổi học suy từ nội dung buổi | M2-T11 | P1 | DONE | gameForLesson.test.ts đạt; E2E kết quả, luyện tập, trò Săn phím rồi tới bài tiếp theo |
| M3-T02 | Trò Hứng nốt rơi và Bắn bóng trên khuông | M3-T01 | P2 | DONE | NoteCatchGame.test.ts đạt; E2E đánh đúng thì hứng hoặc bắn trúng, sai thì mất chuỗi |
| M3-T03 | Trò Đèn giao thông tiết tấu | M3-T01 | P2 | DONE | RhythmTrainGame.test.ts đạt; E2E gõ vào ô dấu lặng thì phanh gấp |
| M3-T04 | Trò Giai điệu bí ẩn luyện tai | M3-T01 | P2 | DONE | EchoMelodyGame.test.ts đạt; E2E nghe rồi đánh lại, đoạn dài dần tới hết 5 vòng |
| M3-T05 | Trò Săn phím và Đố số ngón tay | M3-T01 | P2 | DONE | KeyHuntGame.test.ts đạt; E2E đánh phím dưới ngón được làm sáng |
| M3-T06 | Mục Trò chơi với tab Theo trò và Theo buổi học | M3-T01 | P1 | DONE | catalog.test.ts đạt; E2E có 2 tab; E2E trò của buổi chưa học có nhãn "Chưa học" |
| M3-T07 | Bốn trò tự do: Đua đọc nốt, Nghe nốt đoán phím, Thám tử quãng, Giữ nhịp tim | M3-T06 | P2 | DONE | arcade.test.ts và unit test từng trò đạt; E2E từng trò đạt trong games-menu.spec.ts |
| M3-T08 | Trò Săn nốt: nhạc tự chạy, dừng ở nốt mục tiêu chờ đánh đúng | M3-T06 | P2 | DONE | NoteHunterGame.test.ts đạt; E2E sai vẫn chờ và hết bài lưu kết quả; E2E mở Cài đặt giữa ván thì tạm dừng |
| M3-T09 | Trò Flappy Note: mỗi nốt đúng là một lần vỗ cánh | M3-T06 | P2 | DONE | FlappyNoteGame.test.ts đạt; E2E sai không cất cánh và đúng thì sang nốt kế; E2E kết quả lưu kỷ lục |
| M3-T10 | Trò Bóng bay nốt nhạc gồm kiểu Thường và Tìm nốt | M3-T06 | P2 | DONE | BalloonPopGame.test.ts đạt; E2E đúng nốt thì nổ; E2E trúng bom nổ hết bóng và trừ điểm |
| M3-T11 | Trò VietPiano F1 Racing: tay trái lái, tay phải đọc nốt | M3-T06 | P2 | DONE | F1RacingGame.test.ts và track.test.ts đạt; E2E đua hết chặng Dễ có kết quả, cúp và xếp hạng; E2E rút đàn MIDI thì tự tạm dừng |
| M3-T12 | Trò Thu hoạch cà chua | M3-T06 | P2 | DONE | TomatoHarvestGame.test.ts đạt; E2E cấp Vừa giữ nốt khi sai và điểm không âm; E2E hai Note On trùng chỉ tính một lần |
| M3-T13 | Quỹ thời gian chơi game theo hồ sơ | M3-T06 | P2 | DONE | gameTimeStore.test.ts đạt: bắt đầu với 10 phút và lưu thời gian còn lại |

## M4 – Nhận xét bằng AI cục bộ và cô giáo giọng nói tiếng Việt hoạt động offline

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M4-T01 | Nhận xét bài học bằng Ollama cục bộ, mặc định tắt | M2-T03 | P2 | DONE | coach.test.ts đạt; E2E Ollama giả hiện nhận xét sau khi hoàn thành bài; E2E mặc định không gọi Ollama |
| M4-T02 | Lưu nhận xét AI của buổi học và bài Thư viện | M4-T01 | P2 | DONE | E2E nhận xét buổi học còn sau khi tải lại; E2E nhận xét bài thư viện xem lại được sau khi tải lại |
| M4-T03 | Proxy /ollama để iPad trong LAN dùng chung AI của máy chạy server | M4-T01 | P3 | DONE | vite.config.ts chỉ proxy /ollama/api/tags và /ollama/api/chat; E2E ai-coach gọi proxy theo baseURL |
| M4-T04 | Hàng đợi lời nói của cô giáo và câu nhắc trong Wait Mode | M2-T02 | P1 | DONE | VoiceTeacher.test.ts, WaitVoiceCoach.test.ts và phrases.test.ts đạt; E2E chuyển bài thì huỷ câu cũ; E2E giao diện người lớn mặc định cô không đọc |
| M4-T05 | Giọng cô giáo thu sẵn mp3 phát offline | M4-T04 | P1 | DONE | catalog.test.ts đạt; E2E phát mp3 theo từng câu đơn; E2E câu bị ngắt không báo nhầm máy chưa có giọng |
| M4-T06 | Cô đọc đề và đọc lỗi trong câu đố | M4-T04 | P2 | DONE | E2E trắc nghiệm đọc đề và đọc lỗi kèm đáp án đúng; E2E bài đọc nốt nói nốt vừa chọn khi sai |

## M5 – Đàn MIDI mọi hãng dùng được qua một lớp chung, kiểm chứng bằng thiết bị mô phỏng

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M5-T01 | Parser luồng byte MIDI có running status, real-time và SysEx | M0-T01 | P0 | DONE | messages.test.ts đạt |
| M5-T02 | MidiEngine: tự kết nối lại, cắm rút nóng, chống kẹt phím | M5-T01 | P0 | DONE | MidiEngine.test.ts đạt; MIDIInputProvider.test.ts đạt; E2E cắm và rút thiết bị mô phỏng |
| M5-T03 | Adapter Web MIDI và báo không hỗ trợ trên trình duyệt không có Web MIDI | M5-T02 | P0 | DONE | E2E bật trong Cài đặt thấy tên đàn và nốt từ đàn chuyển nốt; E2E trình duyệt không có Web MIDI thì báo rõ |
| M5-T04 | Cấu hình từng đàn lưu theo tên và nhận dạng hãng để gợi ý mặc định | M5-T02 | P1 | DONE | deviceConfig.test.ts và deviceProfiles.test.ts đạt; E2E đổi quãng tám và tắt thiết bị có tác dụng |
| M5-T05 | Màn Quản lý thiết bị MIDI và Kiểm tra tín hiệu trong Cài đặt | M5-T04 | P1 | DONE | E2E liệt kê nhiều hãng và kiểm tra tín hiệu đạt |
| M5-T06 | Tiếng piano cho controller không loa | M5-T02 | P2 | DONE | MidiSoundMonitor.test.ts đạt; Không cập nhật isPlayingUntil nên màn học không bỏ nốt |
| M5-T07 | Thiết bị MIDI mô phỏng để test, mặc định tắt | M5-T02 | P1 | DONE | E2E bấm phím trên hình thì nốt đi vào bài luyện tập; Tên thiết bị luôn có chữ "Mô phỏng" |
| M5-T08 | Cầu nối native phía web theo giao thức JSON v1 | M5-T02 | P1 | DONE | NativeBridgeBackend.test.ts đạt: bắt tay, lỗi và Bluetooth |
| M5-T09 | Đàn MIDI bấm nút điều hướng khi màn không nghe nốt | M5-T02 | P1 | DONE | midiNav.test.ts đạt; E2E phím trắng là Tiếp, phím đen là Trước; E2E hai phím đen về Trang chủ; Phím đã bấm nút không thành nốt của màn |

## M6 – Màn Luyện tập chấm được hai tay, từng tay và pedal trên 50 bài khuông đôi

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M6-T01 | Chấm cả hai tay ở Wait Mode khi dùng đàn MIDI hoặc bàn phím ảo | M1-T09, M5-T03 | P0 | DONE | PracticeEngine.test.ts đạt; E2E Romance hai tay chấm cả hai tay qua đàn MIDI và bàn phím ảo; E2E micro chỉ chấm tay phải |
| M6-T02 | Chọn Hai tay, Tay phải hoặc Tay trái ở màn Luyện tập | M6-T01 | P1 | DONE | handPractice.test.ts đạt; E2E tay trái chấm đủ nốt hợp âm, micro bỏ hợp âm; E2E bài thay phiên chỉ chấm nốt của tay đang tập |
| M6-T03 | Nút Nghe mẫu phát từ đầu ô nhịp đang tập | M6-T01 | P2 | DONE | listenSample.test.ts đạt; E2E con trỏ chạy theo tiếng đàn; E2E không chấm nốt lúc đang phát |
| M6-T04 | Chấm pedal ở màn Luyện tập khi có đàn MIDI | M2-T12, M5-T03 | P2 | DONE | PracticePedal.test.ts đạt; E2E thay pedal đúng mỗi ô được 100%; E2E không có đàn MIDI thì không đo và không tính điểm |
| M6-T05 | Trang Thư viện bài hát với 50 bài khuông đôi có pedal | M6-T01 | P1 | DONE | E2E cả 50 bài vẽ được khuông đôi kèm ký hiệu pedal; E2E lọc và tìm kiếm được |
| M6-T06 | Khuông nhạc đứng yên khi đổi nốt, đổi tay và đạp pedal | M0-T06 | P1 | DONE | scoreFit.test.ts đạt; E2E khuông Romance đứng yên theo chiều dọc; E2E đạp pedal không làm hàng điều khiển xuống dòng |
| M6-T07 | Tuỳ chọn tự ẩn bàn phím ảo khi đang đánh | M0-T08 | P3 | DONE | E2E chỉ ẩn khi dùng micro; E2E tắt micro thì hiện lại |

## M7 – Module cho người mới: luyện 5 ngón liên tục và Khám phá nốt nhạc nối được với trò chơi

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M7-T01 | Sinh chuỗi 8 nốt 5 ngón theo seed với ba mức độ khó | M0-T01 | P1 | DONE | generator.test.ts đạt; Cùng seed cho cùng chuỗi |
| M7-T02 | Wait Mode 5 ngón và buổi tập liên tục nhiều chuỗi | M7-T01 | P1 | DONE | FiveFingerDrill.test.ts và FiveFingerSession.test.ts đạt; E2E đúng 8 nốt thì tự sang chuỗi mới; E2E buổi 5 chuỗi kết thúc đúng |
| M7-T03 | Thống kê 5 ngón theo hồ sơ và gợi ý độ khó | M7-T02 | P2 | DONE | stats.test.ts đạt; Không kết luận sai ngón |
| M7-T04 | Khoá hai tay cùng lúc ở 5 ngón khi chỉ có micro | M7-T02 | P1 | DONE | E2E hai tay cùng lúc chấm được bằng bàn phím ảo; FiveFingerScreen khoá nút Bắt đầu và có thông báo khi chỉ có micro |
| M7-T05 | Mô hình nốt và 8 chặng Khám phá nốt nhạc | M0-T01 | P1 | DONE | musicModel.test.ts và stages.test.ts đạt; E2E màn tổng quan hiển thị đủ 8 chặng |
| M7-T06 | Engine hoạt động Khám phá nốt nhạc và màn học theo chặng | M7-T05 | P1 | DONE | NoteDiscoveryEngine.test.ts đạt; E2E vào thẳng chặng 2 qua URL và tương tác phím C4 |
| M7-T07 | Ôn tập thích ứng theo mức thành thạo từng nốt | M7-T06 | P1 | DONE | AdaptiveReviewService.test.ts đạt |
| M7-T08 | Bóng bay Tìm nốt lấy nốt ưu tiên từ tiến độ Khám phá nốt nhạc | M7-T07, M3-T10 | P2 | DONE | NotePoolProvider.test.ts đạt; BalloonPopScreen gọi getForBalloonHunt |
| M7-T09 | Thu hoạch cà chua dùng tập nốt đã học từ Khám phá nốt nhạc | M7-T07, M3-T12 | P2 | TODO | TomatoHarvestScreen dùng cả notes lẫn suggestedDifficulty của getForTomatoHarvest; Chưa có dữ liệu thì dùng tập C4, D4, E4 |
| M7-T10 | Flappy Note dùng tập nốt đã học từ Khám phá nốt nhạc | M7-T07, M3-T09 | P2 | TODO | FlappyNoteScreen gọi getForFlappyNote; Unit test cho getForFlappyNote đạt; Chưa có dữ liệu thì dùng tập C4, D4, E4 |
| M7-T11 | F1 Racing dùng dải nốt đã học từ Khám phá nốt nhạc | M7-T07, M3-T11 | P2 | TODO | F1RacingScreen gọi getForF1Racing; Phím điều hướng vẫn tách khỏi tầm nốt luyện tập; Chưa có dữ liệu thì dùng tập C4, D4, E4 |

## M8 – Tài liệu khớp với code hiện tại và gỡ phần tạm thời

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M8-T01 | Cập nhật giới hạn và kiến trúc lỗi thời trong README | M6-T01 | P2 | DONE | Mục Giới hạn không còn ghi chưa hỗ trợ hai tay cùng lúc; Sơ đồ kiến trúc không còn ghi MIDIInputProvider là việc sau này |
| M8-T02 | Thêm Khám phá nốt nhạc và Thu hoạch cà chua vào kiến trúc trong CLAUDE.md | M7-T07, M3-T12 | P3 | DONE | CLAUDE.md có mục cho src/core/noteDiscovery; CLAUDE.md có mục cho src/core/tomatoHarvest |
| M8-T03 | Xoá dòng phiên bản tạm dọc mép trái khi người dùng báo | — | P3 | BLOCKED | Người dùng xác nhận được xoá; App.tsx không còn AppVersionSide; E2E dòng phiên bản cuối trang vẫn đạt |
| M8-T04 | Gỡ Nhật ký Biểu diễn tạm thời theo docs/perform-log.md | — | P2 | BLOCKED | Người dùng báo đã đủ dữ liệu điều tra; Không còn core/performLog, máy ghi `__vplog`, `npm run perflog`; E2E Biểu diễn vẫn đạt |
| M8-T05 | Sửa thời lượng e2e toàn bộ trong CLAUDE.md (ghi 8–10 phút, thực tế ~17 phút) | — | P3 | TODO | CLAUDE.md ghi đúng thời lượng đo được |

## M9 – Trải nghiệm chính được xác nhận trên iPad thật và đàn thật

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M9-T01 | Chạy checklist Wait Mode qua micro trên iPad với Clavinova CLP-123 | M1-T01 | P0 | BLOCKED | Mỗi phím hiện đúng một nốt; Giữ phím lâu không nhảy nốt; Nốt lặp cần đánh lại phím; Ghi lại thiết bị và ngày thử |
| M9-T02 | Kiểm tra cài PWA và chạy offline trên iPad | M0-T10 | P0 | BLOCKED | Thêm được vào màn hình chính; Bật chế độ máy bay vẫn mở và dùng được app |
| M9-T03 | Kiểm tra vòng đời micro trên iPad khi khoá màn hình hoặc chuyển app | M0-T02 | P0 | BLOCKED | Quay lại thấy nút Bật lại micro; Chấm cam micro tắt khi app ở nền |
| M9-T04 | Hiệu chỉnh ngưỡng nhận diện micro với CLP-123 thật | M9-T01 | P1 | BLOCKED | Có bộ ngưỡng đã thử trên đàn thật; Mọi thay đổi ngưỡng kèm test mô phỏng chuỗi khung |
| M9-T05 | Đo độ trễ micro trên iPad thật cho bài Biểu diễn | M9-T01 | P1 | BLOCKED | Có số đo độ trễ thay cho giá trị bù cố định 60 ms; Điểm nhịp hợp lý khi đánh theo click |
| M9-T06 | Kiểm tra giáo trình trên Safari iPadOS | M2-T04 | P1 | BLOCKED | AudioContext phát được mẫu; IndexedDB còn tiến độ sau khi mở lại; Bố cục không che nút |
| M9-T07 | Kiểm tra cô giáo giọng nói trên iPad thật | M4-T05 | P1 | BLOCKED | Nghe được giọng thu sẵn; Micro không nhận lời cô thành nốt; Không nói lúc phát mẫu |
| M9-T08 | Chạy checklist 5 ngón bằng micro trên iPad Safari | M7-T02 | P1 | BLOCKED | Nốt lặp không nhảy 2 bước; Tay trái C3–G3 nhận đúng quãng tám; Luân phiên không nhận âm ngân thành nốt sau |
| M9-T09 | Kiểm tra 5 ngón hai tay bằng bàn phím ảo đa chạm trên iPad | M7-T04 | P2 | BLOCKED | Chạm hai phím cùng lúc thì qua bước; Chạm cách nhau trên 0,25 s hiện "chưa cùng lúc" |
| M9-T10 | Kiểm tra bố cục và luồng 5 ngón trên thiết bị thật | M7-T03 | P2 | BLOCKED | Dark mode và iPad dọc không che nút; Đổi hồ sơ cho thống kê riêng; Luyện lại mở đúng chuỗi cũ; Thế Rê trưởng và Fa chấm đúng phím đen |
| M9-T11 | Kiểm tra "Khám phá âm thanh" trên iPad với trẻ 4–6 tuổi | M9-T01 | P1 | BLOCKED | Micro phân loại đúng cao / thấp, dài / ngắn trên đàn thật; Bé tự làm được không cần đọc chữ |
| M9-T12 | Kiểm tra "Đố bé nốt gì?" trên iPad với trẻ thật | M9-T07 | P1 | BLOCKED | Chạm ô hình nốt chính xác; Giọng cô nghe rõ ở cả 4 tốc độ đọc; Gợi ý 4 bậc dễ hiểu với bé |
| M9-T13 | Kiểm tra "Cầu vồng hai bàn tay" trên iPad (micro một tay) | M9-T01 | P2 | BLOCKED | Micro chấm đúng tay đang tập; Bố cục cầu vồng + hình nốt không che nút |
| M9-T14 | Kiểm tra Chương 0 + Công cụ Khám phá nốt trên iPad (checklist docs/music-intro.md) | M9-T01 | P2 | BLOCKED | Đạt checklist trong docs/music-intro.md |

## M10 – Đàn MIDI thật trên Windows qua được checklist và có bảng tương thích

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M10-T01 | Chạy checklist kết nối MIDI trên đàn thật ở Chrome hoặc Edge | M5-T05 | P1 | BLOCKED | Cắm rút nóng tự nhận lại; Rút đàn khi giữ phím không kẹt nốt; Từ chối quyền có nút Thử lại; Tải lại trang còn nguyên cấu hình |
| M10-T02 | Chạy checklist tín hiệu MIDI trên đàn thật | M10-T01 | P1 | BLOCKED | Phím thấp nhất và cao nhất đúng tên nốt; Lực gõ hiện trong 1–127; Half-pedal không nhảy nút nhiều lần; Lọc kênh chỉ nhận đúng phần |
| M10-T03 | Chạy checklist âm thanh trên controller không loa và đàn có loa | M10-T01 | P2 | BLOCKED | Controller không loa có tiếng và độ trễ chấp nhận được; Pedal giữ và nhả tiếng đúng; Đàn có loa thì app không phát tiếng ở chế độ Tự động |
| M10-T04 | Chạy bài học và trò chơi trên đàn MIDI thật | M10-T01 | P1 | BLOCKED | Luyện tập chấm cả hai tay và pedal; Biểu diễn chấm trường độ theo Note Off; Điều hướng bằng phím đàn đúng; Controller 25 phím chỉnh Quãng tám chơi được |
| M10-T05 | Chạy checklist 5 ngón trên đàn MIDI thật | M10-T01, M7-T04 | P2 | BLOCKED | Hai tay cùng lúc đạt ở 3 mức độ đồng thời; Giữ phím không tính lặp; Rút dây không treo; Đàn có loa và micro bật thì nốt chỉ tính một lần |
| M10-T06 | Ghi kết quả đàn đã thử vào bảng tương thích trong docs/midi.md | M10-T01 | P2 | BLOCKED | Mỗi dòng ✅ có thiết bị, hệ điều hành, trình duyệt, kết nối, ngày và người thử |
| M10-T07 | Chạy "Cầu vồng hai bàn tay" hai tay trên đàn MIDI thật | M10-T01 | P2 | BLOCKED | Hai tay cùng bước, ngược chiều, trường độ chấm đúng theo Note On / Note Off |
| M10-T08 | Chạy AI Piano Coach + Luyện kỹ thuật trên đàn MIDI thật, đo độ trễ | M10-T01 | P1 | BLOCKED | Chấm theo bản nhạc khớp với nốt đã đánh; Mốc timeStamp đàn thật không lệch (nghi lệch qua Nhật ký Biểu diễn) |
| M10-T09 | Biểu diễn Happy Birthday 3 cấp + pedal trên đàn MIDI thật | M10-T01 | P2 | BLOCKED | Chấm trường độ và pedal đúng; Không nhận nhầm nốt hoà âm |

## M11 – App iPad Core MIDI chạy được với đàn thật

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M11-T01 | Tạo dự án Xcode SwiftUI với WKWebView nạp bản build web offline | M5-T08 | P1 | BLOCKED | Build được trong Xcode; App mở bản web đóng gói khi không có mạng trên iPad |
| M11-T02 | Hoàn thiện MidiBridge.swift từ bản tham khảo | M11-T01 | P1 | BLOCKED | Biên dịch và chạy trên iPad; Gửi đúng tin ports và data theo giao thức v1 |
| M11-T03 | Cấp quyền micro trong WKWebView | M11-T01 | P1 | BLOCKED | Có NSMicrophoneUsageDescription; getUserMedia chạy trong app và nhận được nốt |
| M11-T04 | Nút ghép Bluetooth MIDI trong app iPad | M11-T02 | P2 | BLOCKED | pairBluetooth mở CABTMIDICentralViewController; Đàn BLE đã ghép hiện trong danh sách |
| M11-T05 | Chạy checklist MIDI trên iPad với đàn USB-C và đàn Bluetooth | M11-T02, M11-T04 | P1 | BLOCKED | Checklist kết nối và tín hiệu đạt trên cả hai loại đàn; Cột iPad của bảng tương thích được cập nhật |
| M11-T06 | App vỏ WebView2 cho Windows khi đàn BLE không lộ qua Web MIDI | M10-T01 | P3 | TODO | Chỉ làm khi M10-T01 cho thấy đàn BLE không lộ qua Web MIDI; Dùng cùng giao thức với platform windows; Đàn BLE hiện trong danh sách |

## M12 – Đã làm sau 05/11/2026 (bổ sung khi rà soát 01/12)

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M12-T01 | AI Piano Coach: log MIDI gốc, chấm theo bản nhạc, nhận xét AI cục bộ có xác minh (v2.18–v2.22, docs/ai-coach) | M4-T01 | P1 | DONE | e2e coach.spec.ts đạt; AI không tạo / sửa điểm |
| M12-T02 | Lối tắt cá nhân Quick Access + Lối tắt thông minh (v2.19–v2.20, docs/shortcuts.md, docs/smart-shortcuts.md) | — | P2 | DONE | e2e shortcuts.spec.ts đạt |
| M12-T03 | Ẩn / hiện bộ đếm đúng – sai ở màn Luyện tập (v2.20) | — | P3 | DONE | e2e đạt |
| M12-T04 | Luyện kỹ thuật ngón tay 67 bài + AI Smart Practice (v2.24, docs/finger-coach) | M12-T01 | P1 | DONE | e2e technique.spec.ts đạt |
| M12-T05 | Nhật ký Biểu diễn TẠM THỜI để điều tra chấm sai (v2.24, docs/perform-log.md) | — | P1 | DONE | e2e perform-log.spec.ts đạt; gỡ ở M8-T04 |
| M12-T06 | "Khám phá âm thanh — Cao độ và Trường độ" cho bé 4–6 tuổi (v2.29, docs/sound-explore.md) | — | P1 | DONE | e2e sound-explore.spec.ts đạt; thử thật ở M9-T11 |
| M12-T07 | Trò "Đố bé nốt gì?" + gợi ý thông minh 4 bậc + ⚡ tốc độ (v2.29, v2.46, docs/note-quiz.md) | — | P1 | DONE | e2e note-quiz.spec.ts đạt; thử thật ở M9-T12 |
| M12-T08 | Thư viện: Canon in D, A B C Song, dấu lặng tay phải, bài chép từ sách PPS (v2.32–v2.45) | M0-T07 | P2 | DONE | lessons.test.ts + e2e song-library.spec.ts đạt |
| M12-T09 | Trò "Cầu vồng hai bàn tay" 7 chế độ (v2.35–v2.45, docs/rainbow-hands.md) | — | P1 | DONE | e2e rainbow-hands.spec.ts đạt; thử thật ở M9-T13, M10-T07 |
| M12-T10 | Trang chủ mới: thẻ Hôm nay, lưới mục, hàng Nhập môn 5 bước (v2.46, v2.48) | — | P2 | DONE | e2e app.spec.ts đạt |
| M12-T11 | Bài cá nhân `src/core/lessons/personal/` không commit / không deploy (v2.46) | M0-T07 | P3 | DONE | .gitignore + lessons.test.ts kiểm cả bài cá nhân |
| M12-T12 | Chương 0 "Khám phá âm nhạc và đàn piano" + Công cụ Khám phá nốt (v2.47, docs/music-intro.md) | M7-T07 | P1 | DONE | e2e music-intro.spec.ts đạt; thử thật ở M9-T14 |

## M13 – Chờ quyết định của chủ dự án

| Mã | Tiêu đề | Phụ thuộc | Ưu tiên | Trạng thái | Nghiệm thu |
|---|---|---|---|---|---|
| M13-T01 | Hai giáo trình dẫn dắt hiện tên nốt Đô Rê Mi hay C4 / G4 (labelStyle 'letter') | — | P2 | BLOCKED | Chủ dự án chọn; đổi nhãn + e2e |
| M13-T02 | Nghe duyệt hoà âm Happy Birthday bản Trung cấp / Nâng cao (docs/happy-birthday.md mục 5) | — | P2 | BLOCKED | Chủ dự án duyệt hoặc ghi chỗ cần sửa |
| M13-T03 | Duyệt S1–S8 của Lối tắt thông minh (docs/smart-shortcuts.md) | M12-T02 | P3 | BLOCKED | Từng mục Approved / Rejected |
| M13-T04 | Duyệt D12 chấm lượt chơi lại của AI Coach (docs/ai-coach/architecture.md) | M12-T01 | P3 | BLOCKED | Approved / Rejected |
| M13-T05 | Duyệt 6 quyết định của "Đố bé nốt gì?" (docs/note-quiz.md) | M12-T07 | P3 | BLOCKED | Từng mục Approved / Rejected |

## Nhật ký rà soát

| Ngày | Mục | Thay đổi | Bằng chứng |
|---|---|---|---|
| 01/12/2026 | M7-T09 | IN_PROGRESS → TODO | Không có `getForTomatoHarvest`; cà chua chỉ dùng `suggestedTomatoDifficulty` (độ khó), CHƯA dùng tập nốt đã học (`curriculum/learnedNotes.ts`) |
| 01/12/2026 | M7-T10, M7-T11 | IN_PROGRESS → TODO | Không có `getForFlappyNote` / `getForF1Racing`; màn Flappy / F1 không đọc nốt đã học; không phiên nào đang làm |
| 01/12/2026 | M8-T01 | giữ TODO | README.md mục 7 vẫn ghi "chưa hỗ trợ … hai tay cùng lúc"; sơ đồ vẫn "(sau này: MIDIInputProvider)" |
| 01/12/2026 | M8-T02 | giữ TODO | CLAUDE.md đã có "Khám phá nốt nhạc" (nằm trong core/curriculum, không có thư mục noteDiscovery); CHƯA có dòng cho core/tomatoHarvest |
| 01/12/2026 | M8-T03 | giữ BLOCKED | App.tsx vẫn có AppVersionSide; người dùng chưa báo xoá |
| 01/12/2026 | M9-T01…T10 | giữ BLOCKED | Chưa có bằng chứng thử trên iPad thật |
| 01/12/2026 | M10-T01…T06 | giữ BLOCKED | Bảng tương thích docs/midi.md chưa có dòng ✅ phần cứng. Máy dev có cáp MIDI CH345 nhưng chưa chạy checklist |
| 01/12/2026 | M11-T01…T06 | giữ nguyên | Chỉ có native/ios/MidiBridge.swift tham khảo, chưa có dự án Xcode |
| 01/12/2026 | M8-T04/T05, M9-T11…T14, M10-T07…T09, M12, M13 | thêm mới | Theo git log 05/11–01/12 (v2.18–v2.48) và các mục "chờ duyệt" trong docs |
| 01/12/2026 | M8-T01 | TODO → DONE | README: sơ đồ có MidiEngine → MIDIInputProvider, bảng module có dòng MIDI; mục Giới hạn: micro một nốt, hai tay chấm qua MIDI / bàn phím ảo, tầm Si1–Đô8, iPad cần app native |
| 01/12/2026 | M8-T02 | TODO → DONE | CLAUDE.md thêm `tomatoHarvest/`; docs/architecture.md thêm mục `tomatoHarvest/`. Khám phá nốt nhạc nằm trong `core/curriculum` (không có thư mục noteDiscovery), CLAUDE.md đã ghi từ trước |
