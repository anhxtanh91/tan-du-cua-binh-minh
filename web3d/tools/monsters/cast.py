"""Từng người trong game: màu và đồ mặc. Chữ khoá đọc ở person() và head() trong people.py; mặt mũi theo ảnh chân dung ở assets/portraits."""
from people import (BONE, GOLD, IRON, IRON2, LEATHER, PALE, ROSY, SKIN, TAN, WOOD, t_axe, t_bow, t_cane, t_hammer, t_harp, t_lantern, t_orb, t_sledge, t_spear, t_staff, t_sword)

man = lambda **a: dict(dict(skin=SKIN, hair='#4a3022', style='short', shoe='#4c3226', pants='#5a4534'), **a)
woman = lambda **a: dict(dict(skin=PALE, hair='#4a2e24', style='bun', fem=1, lash=1, w=4.4, shoe='#4c3226', belt=LEATHER, armr=1.5), **a)
elder = lambda **a: dict(dict(skin=PALE, hair='#d4c9ba', style='bald', beard='long', old=1, flare=5.8, hem=1.6, stoop=0.08, shoe='#4c3226'), **a)
soldier = lambda **a: dict(dict(skin=SKIN, hair='#4a3022', style='crop', hat='kettle', stern=1, top='#7a818c', sleeve='#7a818c', tail=3, pants='#4a4a56', shoe='#3f2c26', boot=1, glove=LEATHER, hold=t_spear), **a)
child = lambda **a: dict(dict(S=0.8, hs=1.12, skin=ROSY, blush=1, nobrow=1, w=4.4, shoe='#5a3426', armr=1.5, fore=ROSY), **a)

PEOPLE = dict(
    # làng Peacehaven
    farmer=man(skin=TAN, beard='stubble', top='#cdb88c', bib='#7a5a3a', fore=TAN),
    hanna=woman(blush=1, top='#dcc9a4', chest='#4f7d74', skirt='#43655f', apron='#e2d2ae', fore=PALE),
    lady=woman(style='braid', hair='#3c2822', top='#dcc9a4', chest='#5d8a5a', skirt='#4d7350', shawl='#b08a4e', puff='#dcc9a4', trim='#b08a4e', blush=1),
    bram=man(beard='full', hair='#6a4a34', hat='brim', hatc='#7d5a3a', feather='#c8573f', top='#7c6440', shirt='#cdb88c', tail=3, pants='#5a4534', belly=1, boot=1, strap=LEATHER),
    merchant=man(beard='full', hair='#7a5638', hat='brim', hatc='#8f6d45', band='#5a3a2a', top='#75703f', shirt='#d6c398', tail=4, pack='#8a6238', boot=1, belly=1),
    garan=man(style='short', beard='full', stern=1, w=5.8, armr=2.1, fist=1.8, top='#d9c8a0', sleeve='#d9c8a0', fore=SKIN, apron='#7b4c2e', pants='#4c3f3a', boot=1),
    smith=man(skin=TAN, hair='#7a3c26', style='bald', beard='full', stern=1, w=6, armr=2.2, fist=1.8, top='#5f6470', sleeve=TAN, fore=TAN, apron='#5a3a2c', pants='#4a3a34', boot=1, glove='#5a3a2c'),
    maren=elder(style='part', top='#7a5638', skirt='#7a5638', mantle='#8f6a44', belt='#4f3425', hold=t_staff),
    elder_m=elder(style='long', elf=1, circlet=GOLD, beard=None, stoop=0, top='#e0d6bc', skirt='#e0d6bc', trim=GOLD, cape='#5e8a63', mantle='#5e8a63', hold=t_orb, belt=GOLD, hem=1.2),
    elder_f=woman(skin=PALE, hair='#cfc4b8', style='bun', old=1, lash=0, top='#e0d3b6', skirt='#cdbb98', shawl='#87587a', hem=1.8, stoop=0.08, tie='#87587a'),
    grandma=woman(skin=PALE, hair='#cbbfb4', style='bun', old=1, lash=0, top='#a05a4c', skirt='#8a4d44', apron='#e2d6b8', stoop=0.12, hem=1.8, hold=t_cane),
    oldwoman=woman(skin=TAN, hair='#cbbfb4', style='bald', hat='scarf', hatc='#5f7d8c', old=1, lash=0, top='#6d5a48', skirt='#5c4d44', shawl='#a3814e', stoop=0.14, hem=1.8, hold=t_cane),
    girl=child(hair='#8e4a2e', style='pig', fem=1, top='#c25d4e', skirt='#c25d4e', hem=5, flare=5.6, apron='#ecdcbc', sleeve='#ecdcbc', pants=ROSY, sock='#ecdcbc', belt=None),
    lena=child(S=0.84, hair='#c08a4a', style='long', fem=1, top='#5f7fa0', skirt='#5f7fa0', hem=4, flare=5.4, sleeve='#e0d3b6', pants=ROSY, scarf='#c9a15a', belt=None, tie='#c25d4e'),
    kid=child(S=0.76, hair='#3a2a28', style='bun', fem=1, top='#d0a048', skirt='#d0a048', hem=5, flare=5.4, sleeve='#ecdcbc', pants=ROSY, tie='#c25d4e', belt=None),
    boy=child(hair='#7a4a2c', style='kid', top='#5c7f96', pants='#6a4f3a', scarf='#b9986a'),
    boy1=child(hair='#6a4028', style='kid', top='#d8c8a0', bib='#5f7a5a', pants='#5f7a5a', sleeve='#d8c8a0', belt=None),
    boy2=child(S=0.84, hair='#c2894c', style='kid', top='#b0563f', pants='#54402f', hat='flat', hatc='#7a6a4a', shirt='#e0d3b6'),
    # khách đường, thợ, thuyền
    porter=man(skin=TAN, hair='#3c2a22', stern=1, w=5.6, armr=2, top='#c8b48a', scarf='#9c6a44', strap=LEATHER, fore=TAN, sleeve='#c8b48a', pants='#54483c'),
    walker=man(hair='#7a5230', style='messy', top='#4f7484', tail=3, scarf='#c9a25c', pack='#7a5a3a', boot=1),
    shopper=man(hair='#8c6238', style='slick', hat='flat', hatc='#6a5a48', top='#8d5f7a', shirt='#dccfae', tail=2, pants='#4c4650', buttons=None),
    toma=man(hair='#5a3a28', style='messy', hat='cap', hatc='#a34c3c', band='#d8c8a0', top='#4a6a8c', tail=2, strap=BONE, hip=None, pants='#5f4c3a', boot=1),
    orin=man(skin=PALE, hair='#a89a88', style='short', beard='short', old=1, hat='straw', hatc='#d6b25e', band='#7a5a34', top='#6e7048', scarf='#d8c8a0', tail=4, pants='#5a4c38', hold=t_staff),
    oldman=elder(style='short', beard='full', top='#6b7f8a', skirt=None, tail=4, pants='#54483c', hold=t_cane, scarf='#a88a5a'),
    oldman1=elder(beard='full', hat='straw', hatc='#cfae62', skirt=None, top='#8a6a44', shirt='#dccfae', tail=3, pants='#54483c', hold=t_cane),
    oldman2=elder(beard='long', hat='cap', hatc='#3f5268', band='#3f5268', skirt=None, top='#4c6076', tail=5, pants='#4a4038', boot=1, buttons='d9b45a'),
    tide=elder(style='part', beard='long', skin=TAN, hat='cap', hatc='#3c4450', band='#2f3640', skirt=None, top='#54606a', cape='#3f5a63', mantle='#3f5a63', tail=5, boot=1, hold=t_staff),
    sage=elder(style='bald', beard='long', top='#d5c9ae', skirt='#d5c9ae', mantle='#b86f3c', trim='#b86f3c', belt='#b86f3c', hold=t_staff, blind=1),
    aldous=elder(style='bald', beard='full', hat='cap', hatc='#6a3f58', band=GOLD, top='#6a4a78', skirt='#6a4a78', trim=GOLD, collar='#e0d6bc', belt=GOLD, glasses=1),
    bard=man(hair='#b0733a', style='part', hat='flat', hatc='#a0403c', feather='#e6d9b0', top='#a0403c', shirt='#e6d9b0', tail=4, cape='#4f6a50', capeL=8, pants='#4c5a48', boot=1, hold=t_harp),
    pg1=woman(skin=TAN, style='bald', hat='scarf', hatc='#b39b74', top='#84694c', skirt='#6d573f', mantle='#5f4a38', hem=2, blush=0),
    pg2=man(hair='#2f2422', style='slick', beard='short', top='#4d6a58', shirt='#dccfae', tail=3, collar='#dccfae', pants='#4a3f3a', boot=1),
    # quý tộc, phép thuật
    lord=man(hair='#3c2c28', style='slick', beard='short', stern=1, top='#8c3a3e', tail=5, trim=GOLD, collar='#6d2a30', buttons='d9b45a', pants='#40363a', boot=1, belt=GOLD),
    doran=man(hair='#5a4438', style='messy', beard='full', top='#6a4450', shirt='#d6c8a8', tail=4, pants='#40383a', boot=1, belly=1),
    noble=man(hair='#241f26', style='slick', beard='short', top='#3f4f80', tail=5, collar='#e0d6bc', buttons='d9b45a', cape='#2f3a60', capeL=10, pants='#34343f', boot=1, belt=GOLD, pads='#3f4f80'),
    mage=man(hair='#5a3a28', hat='hood', hatc='#465a92', top='#465a92', skirt='#465a92', trim=GOLD, belt=GOLD, hem=1.4, flare=5.8, sleeve='#3d4f82', book=1),
    lyra=woman(hair='#6a4630', style='braid', hat='hood', hatc='#e2d8bc', top='#93a37c', skirt='#e2d8bc', cape='#d6cbab', mantle='#93a37c', sleeve='#e2d8bc', hem=1.4, hold=t_lantern, blush=1, trim='#93a37c'),
    lyra_dark=woman(skin='#b9a4b8', hair='#33273c', style='long', top='#cfc7b4', skirt='#a9a08e', hem=1.6, eye='c070e0', sleeve='#b9a4b8', claw=1, belt='#6b4a86', trim='#6b4a86'),
    aelion=man(skin=PALE, hair='#d8b670', style='long', elf=1, top='#55744c', chest='#7a5a38', pads='#7a5a38', tail=4, cape='#46663f', pants='#5a4c38', boot=1, quiver=1, hold=t_bow, lash=0),
    ranger=man(hair='#6a4830', beard='stubble', hat='hood', hatc='#5c7846', top='#7a5836', cape='#5c7846', mantle='#5c7846', tail=4, pants='#54463a', boot=1, quiver=1),
    vex=man(skin=SKIN, hair='#2c2426', hat='hood', hatc='#4a4450', mask='#8c3a3a', stern=1, top='#54464a', tail=4, strap=LEATHER, cape='#4a4450', pants='#3a3438', boot=1, glove='#3a3034', hold=t_sword),
    elf_m=man(skin=PALE, hair='#8c6a42', style='long', elf=1, top='#cdb88c', tail=5, pants='#5e5240', boot=1),
    elf_f=woman(skin=PALE, hair='#8a6640', style='long', elf=1, top='#dcc9a4', chest='#4f7d74', skirt='#43655f', trim='#c9b27a', hem=1.6, fore=PALE),
    elf_girl=child(hair='#8c6a42', style='long', elf=1, fem=1, top='#7fa06a', skirt='#7fa06a', hem=4.4, flare=5.4, sleeve='#ecdcbc', pants=ROSY, belt=None),
    elf_boy=child(hair='#8c6a42', style='part', elf=1, top='#6f9068', tail=3, pants='#6a5640'),
    # lính
    guard=soldier(chest='#8a5434', pads='#8a5434'),
    guard1=soldier(hat='open', trim=IRON2, chest='#5b6f8c', pads=IRON, tabard=None),
    guard2=soldier(chest=IRON, pads=IRON, beard='short', cape='#8c3a3a', capeL=9),
    hq_g1=soldier(hat='open', chest=IRON, pads=GOLD, tabard='#3f4f80', mark='d9b45a', plume='#3f4f80'),
    hq_g2=soldier(hat='open', chest=IRON, pads=GOLD, tabard='#8c3a3e', mark='d9b45a', plume='#8c3a3e'),
    knight=dict(skin=IRON, style='bald', hat='helm', w=5.8, top=IRON, chest='#98a0a8', sleeve=IRON, pads='#98a0a8', tail=3, tabard='#8c3a3e', mark='d9b45a', pants=IRON2, shoe=IRON2, boot=1, glove=IRON2, cape='#8c3a3e', hold=t_sword, armr=1.95),
    iron_guard=dict(skin=IRON2, style='bald', hat='helm', steel='#5d6274', slit='b46ae0', plume='#6b4a86', w=6.4, top='#4b4f60', chest='#666c80', sleeve='#4b4f60', pads='#7d849a', padbig=1, tail=4, pants='#3f4252', shoe='#3f4252', boot=1, glove='#3f4252', cape='#4c3a63', capew=1.3, hold=t_sword, armr=2.2, fist=1.8, gem='b46ae0', S=1.12),
    traitor=soldier(hat=None, style='slick', hair='#2f2628', beard='short', scar=1, chest='#4c4f5a', pads='#6d717c', top='#5a2f34', sleeve='#5a2f34', cape='#5a2430', capeL=12, hold=t_sword, w=5.6, trim=GOLD),
    thrain=dict(S=0.98, skin=TAN, hair='#9a4a28', style='slick', beard='braid', stern=1, w=7, hipw=3.2, short=2.6, armr=2.4, fist=2, top='#5c6270', chest=IRON, pads=IRON2, padbig=1, tail=3, pants='#5a4030', shoe='#4c3226', boot=1, glove=LEATHER, hold=t_sledge, belt=GOLD, hs=1.06),
    # trùm phụ
    gurk=man(skin='#c98a5c', hair='#7a3a26', style='bald', beard='full', stern=1, patch=1, w=6.4, armr=2.3, fist=1.9, top='#6b4a36', sleeve='#c98a5c', chest='#7a5236', pads=IRON2, strap=LEATHER, tail=3, pants='#4a3f3a', boot=1, glove='#4a3a34', hold=t_axe),
    sarn=man(skin=PALE, hair='#241f2a', hat='hood', hatc='#3b3548', mask='#2c2836', stern=1, top='#4a4258', cape='#3b3548', capew=1.35, capeL=13, mantle='#2f2a3a', feathers='#4f4a66', tail=4, pants='#332e3c', boot=1, glove='#2c2836', strap='#8c5a4a', hold=t_sword),
    brakk=dict(S=1, skin='#c08a60', hair='#3a2a28', style='bald', beard='braid', stern=1, hat='open', trim=GOLD, horns=1, w=7.2, hipw=3.2, short=2.6, armr=2.5, fist=2, top='#6a3f34', chest='#7d7f88', pads=IRON2, padbig=1, spikes=1, tail=3, pants='#4a3830', shoe='#3f2c26', boot=1, glove=LEATHER, hold=t_sledge, belt=GOLD, hs=1.06, cape='#7a3a34', capeL=9),
    dorn=man(skin='#b98058', hair='#2f2a30', beard='stubble', stern=1, scar=1, hat='flat', hatc='#3f5f78', w=6.2, armr=2.2, fist=1.8, top='#d8ccb0', sleeve='#b98058', fore='#b98058', vest=None, bib='#3f5f78', teeth=1, belt='#a8483e', pants='#4a5468', boot=1, hold=t_sword),
    # bóng ma
    ghost=dict(skin='#241c34', style='bald', hat='shroud', hatc='#4b4a78', eye='cfe6ff', top='#4b4a78', skirt='#4b4a78', hem=3.4, flare=6, float=1, sleeve='#4b4a78', glove='#8b90b8', mantle='#3c3a62', belt=None, ragged=1, reach=0.5),
    thrall=dict(skin='#241c34', style='bald', hat='shroud', hatc='#66488a', eye='f0a8ff', top='#66488a', skirt='#574078', hem=2.4, flare=6, float=1, sleeve='#66488a', glove='#c8b8d0', mantle='#493464', belt='#c9993f', ragged=1, reach=1, claws=1),
)
PEOPLE = {n: {k: v for k, v in p.items() if v is not None or k in ('belt',)} for n, p in PEOPLE.items()}
