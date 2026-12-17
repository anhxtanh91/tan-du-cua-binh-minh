extends Node
## Chụp khung hội thoại với chân dung từng nhân vật.
## xvfb-run -a godot --path . --rendering-driver opengl3 -- --dialogtest

const LINES := [
	["Kael", "Ta không phải cướp biển. Bram ở Bến Thuyền Gió nhờ ta lên xem vì sao hải đăng tắt."],
	["Nữ tu Lyra", "Ngươi tỉnh rồi à? Đừng cử động mạnh, vết thương trên tay ngươi vẫn còn rỉ dịch đen."],
	["Lyra", "(Cô quay lại. Nửa gương mặt vẫn là Lyra, nửa kia là bóng tối đang sôi.) Ngươi đọc rồi... phải không?"],
	["Trưởng làng Maren", "Lại một kẻ lang thang. Nhà thờ ở phía bắc quảng trường."],
	["Garan", "Thép tốt cần lửa tốt. Mang Tro Hư Không tới đây."],
	["Trưởng bến cảng Bram", "Không có con tàu nào dám nhổ neo đâu."],
	["Lão gác tháp Orin", "Câm mồm đi kẻ có mắt!"],
	["Bóng Ma Non", "Cảm ơn... ấm quá..."],
	["Thợ làm đèn Hanna", "Tối nay sương độc dày lắm."],
	["Người mẹ Lena", "Con trai tôi chìm ngoài bãi đá kia..."],
	["", "(Tiếng sóng vỗ nặng nề. Tiếng gỗ cầu cảng kẽo kẹt.)"],
]


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_run()


func _run() -> void:
	await get_tree().create_timer(3.0).timeout
	var hud = GS.hud
	hud.help_panel.visible = false
	var story = GS.main.story
	story.prologue.active = false
	hud.show_dialog(LINES)
	for i in range(LINES.size()):
		await get_tree().create_timer(0.3).timeout
		await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("res://tests/shots/d%02d.png" % i)
		hud._advance_dialog()
	get_tree().quit()
