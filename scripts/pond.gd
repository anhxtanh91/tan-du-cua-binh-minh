extends Node2D
## Ao nước: dùng shader nước bạn gửi (caustic + specular + bọt sóng ven bờ).
## Mặt nạ pond_mask.png: kênh R = độ gần bờ (1 = sát bờ -> bọt sóng, 0 = nước sâu), A = vùng nước.

const DIR := "res://assets/water/"
## Bán kính elip va chạm (khớp với gen mask: RX 100, RY 56)
const RX := 100.0
const RY := 56.0


func _ready() -> void:
	z_index = 1  # tương đối với World (-10): trên nền đất + lớp đêm, dưới nhân vật
	var bank := Sprite2D.new()
	bank.texture = load(DIR + "pond_bank.png")
	add_child(bank)

	var water := Sprite2D.new()
	water.texture = load(DIR + "pond_mask.png")
	var mat := ShaderMaterial.new()
	mat.shader = load("res://shaders/water.gdshader")
	# Thông số y hệt WaterMaterial.tres
	var p := {
		"WaterColour": Color(0.372549, 0.54902, 0.768627, 0.796078),
		"CausticTextureScale": 0.0055,
		"CausticMovementScale": 25.0,
		"CausticMovementSpeed": 0.9,
		"CausticMovementStrength": 0.035,
		"CausticColour": Color(0.5984, 0.88, 0.88, 0.431373),
		"CausticHighlightColour": Color(1, 1, 1, 1),
		"NoiseScale": 0.02,
		"NoiseModulateSpeed": 0.5,
		"NoiseStrength": 0.5,
		"SpecularNoiseMovementStrength": 100.0,
		"SpecularSpeed": 4.0,
		"SpecularScale1": 0.07,
		"SpecularScale2": 0.4,
		"SpecularThreshold": -0.5,
		"SpecularColour": Color(1, 1, 1, 0.843137),
		"FoamColour": Color(1, 1, 1, 1),
		"WaveSpeed": 5.0,
		"FoamNoiseScale": 8e-06,
		"FoamNoiseAmount": 0.8,
		"FoamFrequency": 32.0,
		"FoamQuantizeAmount": 3.5,
		"CausticTexture": load(DIR + "caustic.png"),
		"CausticHighlightTexture": load(DIR + "caustic_highlights.png"),
		"FoamNoiseTexture": load(DIR + "foam_noise.png"),
	}
	for k in p:
		mat.set_shader_parameter(k, p[k])
	water.material = mat
	add_child(water)

	# Va chạm: vài hình tròn xếp theo elip (không cho lội xuống ao)
	var body := StaticBody2D.new()
	for i in range(9):
		var t := -1.0 + 2.0 * i / 8.0
		var cs := CollisionShape2D.new()
		var c := CircleShape2D.new()
		var half_h := RY * sqrt(max(0.0, 1.0 - t * t)) * 0.85
		c.radius = max(half_h, 10.0)
		cs.shape = c
		cs.position = Vector2(t * (RX - c.radius * 0.8), 0)
		body.add_child(cs)
	add_child(body)


static func contains(center: Vector2, p: Vector2, margin := 0.0) -> bool:
	var d := p - center
	return pow(d.x / (RX + margin), 2) + pow(d.y / (RY + margin), 2) < 1.0
