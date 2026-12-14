extends Node2D
## Điểm tương tác chung (biển báo, tường rào thấp...). Gán callable cho text/action.

var text_func: Callable
var action: Callable
var reach := 24.0


func _ready() -> void:
	add_to_group("interactable")


func interact_text() -> String:
	return text_func.call() if text_func.is_valid() else ""


func interact() -> void:
	if action.is_valid():
		action.call()
