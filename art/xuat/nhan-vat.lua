local G = {}
G.HEAD_FRONT = {"........ssssssss........","......ssssssssssss......",".....ssssssssssssss.....","....ssssssssssssssss....","....ssssssssssssssss....","....ssssssssssssssss....","....ssssssssssssssss....","....ssssssssssssssss....","....ssssssssssssssss....",".uu.ssssssssssssssss....","uttsssssssssssssssss....","utusssssssssssssssss....",".utsssssssssssssssss....","..uussssssssssssssss....","....tssssssssssssst.....",".....tssssssssssst......","......uttttttttu........","........uttttu..........","........uttttu.........."}
G.HEAD_SIDE = {"......sssssss.....","....sssssssssss...","...sssssssssssss..","..ssssssssssssss..","..sssssssssssssss.",".ssssssssssssssss.",".ssssssssssssssss.",".ssssssssssssssss.",".ssssssssssssssss.",".sssssssssssssssss",".sssssssssusssssss",".tssssssssttssssss","..tsssssssuttsssss","...tssssssssssssss","....ttsssssssssss.","......ttsssssssu..",".......uttsssss...",".......utttttt....",".......uttt.......",".......uttt......."}
G.TORSO_FRONT = {"......aabYYYYbbaa.....","....aabbbbbbbbbXbaa...","...abccXXXXXXXXXccba..","..abccbXXWWWXXXXbccba.","..acbbaXWWWWWXXXabbca.",".abcbbaXWWWWXXYYabbcba",".acbbbaXWWWWXXYYabbbca",".accbbaXWWWXXXXYabbcca",".aacbaaYXWWXXWXXabbcaa"}
G.RIGHT_EAR = {".uu.","sttu","ssut","sts.","uu.."}
G.NGAN_FRONT = {".......11111111111......",".....114444443333311....","...1144555444433333311..","..114455544443333333321.","..144554433344433333321.",".11445443333444333333221",".13444433334443333333221",".13344333344333334332221",".13343333443333343322221",".12333334433.33433132221",".12333.3433...331.133221",".1223...33.....1...13221",".122................1221","..12.................21."}
G.NGAN_SIDE = {"......11111111.....","....1144443333111..","...114455443333331.","..11445544333333331",".114455443333333331",".114454433333333331",".13444433333331.131",".1344433333331...1.",".133433333331......",".123333333321......",".12333333321.......",".1223333322........",".122333332.........","..1223332..........","..122233...........","...112221..........",".....111..........."}
G.BUN_FRONT = {"........1111111111......","......114444433331......","....114455444333331.1...","...11445544123333333311.","..114455433.112333333321","..14454433...11233333321","..1444333......113333221",".114433...........133221",".13433.............13221",".1333...............1321",".123.................321",".12...................21"}
G.BUN_SIDE = {"............11111111.....","..........1144443333111..",".........114455443333331.","........11445544333333331",".......114455443333333331","...1111114454433333331131","..1344313444433333331....",".134443313444333333......",".134433313443333332......",".134333313433333332......",".123333213333333321......","..12222113333333322......","...1111112333333322......",".......1223333322........","........122333221........",".........1122211........."}
G.HEAD_DY = {0,0,1,1,0,0,1,0,0,-1,-2,-1,0,-1,-2,-1}
local HAIR, SLEEVE = "[12345]", "[abc]"
local SKIN_ARM = { a = "u", b = "t", c = "s" }
local function person(name, hair, short, swap)
  local pal = {}
  for k, v in pairs(PAL) do pal[k] = v end
  for k, hex in swap:gmatch("(%S)(%x%x%x%x%x%x)") do pal[k] = "#" .. hex end
  local function draw(f)
    local side = f.anim == "walk"
    local src = (side and WALK or IDLE)[f.frame]
    local dy = G.HEAD_DY[(side and 8 or 0) + f.frame]
    local function dot(x, y, c) if pal[c] then gfx.pixel(x, y, pal[c]) end end
    local function sleeve(c, y) return short and y > 30 + dy and SKIN_ARM[c] or c end
    local function lay(x, y, rows, arm)
      for j, row in ipairs(rows) do for i = 1, #row do
        dot(x + i - 1, y + j - 1, arm and sleeve(row:sub(i, i), y + j - 1) or row:sub(i, i))
      end end
    end
    lay(side and 14 or 13, (side and 6 or 5) + dy, side and G.HEAD_SIDE or G.HEAD_FRONT)
    local function own(want)
      for y = 0, 63 do for x = 0, 47 do
        local c = src[y + 1]:sub(x + 1, x + 1)
        local cloth = c:find("[ZYXWabc]") ~= nil
        if c ~= "g" and not c:find(HAIR) and cloth == want then dot(x, y, sleeve(c, y)) end
      end end
    end
    own(false)
    if not side then lay(13, 23 + dy, G.TORSO_FRONT, true) end
    own(true)
    if side then
      for y = 22 + dy, 32 + dy do
        local row = src[y + 1]
        local arm = row:find(SLEEVE)
        arm = arm and arm - 1 or 24
        local back = y < 24 + dy and 21 or 20
        for x = back, arm - 1 do
          if not row:sub(x + 1, x + 1):find("[ZYXW]") then dot(x, y, x == back and "Y" or "X") end
        end
        for x = arm, 29 do if row:sub(x + 1, x + 1):find(HAIR) then dot(x, y, "Y") end end
      end
    end
    if hair == "bob" then
      local cut = 21 + dy
      for y = 0, cut do for x = 0, 47 do
        local c = src[y + 1]:sub(x + 1, x + 1)
        if c:find(HAIR) then
          local open = x > 0 and not src[y + 1]:sub(x, x):find(HAIR)
          dot(x, y, (y == cut or (y == cut - 1 and open)) and "1" or c)
        end
      end end
    elseif side then
      lay(hair == "ngan" and 12 or 6, 4 + dy, hair == "ngan" and G.NGAN_SIDE or G.BUN_SIDE)
    else
      lay(33, 14 + dy, G.RIGHT_EAR)
      lay(13, 3 + dy, hair == "ngan" and G.NGAN_FRONT or G.BUN_FRONT)
    end
  end
  sprite.sheet(name, { w = 48, h = 64, anchor = { 24, 61 }, dirs = 2, mirror = true,
    anims = { idle = { frames = 8, fps = 3 }, walk = { frames = 8, fps = 10 } }, draw = draw })
end
person("nam_sinh", "ngan", true, "112101a 2211e2b 3322f3f 4494659 56a667c ua85c38 td49366 pd97f62 se8b583 Z2c6350 Y3f8567 X56a57d W7cc497 a214b3f b2f6b55 c4a9472 A4a3524 B8a6a47 Ca98659 Dc2a172 Ed8bd90 Fecdab8 m2e1a12 n5a3823 o83573a qa87a55")
person("co_bob", "bob", false, "13f1410 26d2417 396381d 4bb5427 5dc7c3d ucf7a50 tf0b58a pf29d86 sfbd6ad Za8641e Yd08a2a Xeaae3f Wf7cd6b a7f4716 bb87324 cdc9a34 A1d2142 B333a66 C444d80 D5a6498 E7680b0 F9aa3c8 m2e1a12 n5a3823 o83573a qa87a55")
person("bac_gai", "bui", false, "14a4652 277727e 39f9aa3 4c3bfc4 5e4e1e2 ucf7a50 tf0b58a pf29d86 sfbd6ad Z6b3a5e Y945079 Xb96a92 Wd991ad a4f2a48 b7a4167 ca55c83 A17171f B2a2a36 C3a3a48 D4b4b5a E5f5f6f F7c7c8c m2e1a12 n5a3823 o83573a qa87a55")
