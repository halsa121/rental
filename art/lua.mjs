// Sinh Lua cho pixelart.studio từ cùng nguồn vẽ, để hình bạn duyệt trên trang dự án đúng là hình trong game.
import { GRIDS, MATERIALS, RAMPS, SAMPLES } from './nhan-vat.mjs';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&*+-/:;<=>?@^_~|()';

/** Mỗi dòng: các đoạn cùng màu nối nhau, "chữ màu + số px" (không ghi số khi là 1). Dòng giống dòng trên thì ghi "=". */
export function roomLua(name, pic) {
  const colours = [...new Set(pic.data)];
  if (colours.length > LETTERS.length || colours.includes(null)) throw new Error('Quá nhiều màu hoặc có điểm trống');
  const rows = [];
  let last = '';
  for (let y = 0; y < pic.h; y++) {
    let row = '';
    for (let x = 0; x < pic.w;) {
      let n = 1;
      while (x + n < pic.w && pic.get(x + n, y) === pic.get(x, y)) n++;
      row += LETTERS[colours.indexOf(pic.get(x, y))] + (n > 1 ? n : '');
      x += n;
    }
    rows.push(row === last ? '=' : row);
    last = row;
  }
  return `local ROOM_PAL = "${colours.map((c, i) => LETTERS[i] + c.slice(1)).join(' ')}"
local ROOM = [[
${rows.join('\n')}
]]
sprite.sheet("${name}", { w = ${pic.w}, h = ${pic.h}, draw = function()
  local pal, y, last = {}, 0, ""
  for k, hex in ROOM_PAL:gmatch("(%S)(%x%x%x%x%x%x)") do pal[k] = "#" .. hex end
  for row in ROOM:gmatch("[^\\n]+") do
    if row == "=" then row = last end
    local x = 0
    for k, n in row:gmatch("(%D)(%d*)") do
      n = tonumber(n) or 1
      gfx.rect(x, y, n, 1, pal[k])
      x = x + n
    end
    y, last = y + 1, row
  end
end })
`;
}

const list = (a) => `{${a.map((v) => (typeof v === 'number' ? v : `"${v}"`)).join(',')}}`;

export function characterLua() {
  const grids = Object.entries(GRIDS).map(([k, v]) => `G.${k} = ${list(v)}`).join('\n');
  const looks = Object.entries(SAMPLES).filter(([k]) => k !== 'girl').map(([name, s]) => {
    const swap = [['toc', s.toc[1]], ['da', s.da], ['ao', s.ao[1]], ['tay', s.tay], ['quan', s.quan[1]], ['giay', s.giay[1]]]
      .map(([m, r]) => [...MATERIALS[m]].map((l, i) => l + RAMPS[m][r][i].slice(1)).join(' ')).join(' ');
    return `person("${name.replace('-', '_')}", "${s.toc[0]}", ${s.ao[0] === 'tay-ngan'}, "${swap}")`;
  }).join('\n');
  return `local G = {}
${grids}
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
${looks}
`;
}
