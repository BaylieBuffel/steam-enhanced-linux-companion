-- The main window opens before any plugin script runs, so its alpha channel can't be asked for from
-- index.js. Steam's code already does so on Windows: `(isWindows()||underlay)&&(flags|=X.Composited)`.
-- This patch adds a third case: the theme's Window backdrop is Desktop, with Main window ticked.
-- If a Steam update changes that line the patch doesn't match, and the main window stays solid.
local millennium = require("millennium")

local wanted = [[(()=>{try{const v=JSON.parse(localStorage.getItem("se-settings")).values,b=v["blur-windows"];]]
    .. [[return v.backdrop==="clear"&&v.glass!=="off"&&(!Array.isArray(b)||b.includes("main"))}catch{return false}})()]]

local match = [[\(([\w$]+\(\))\s*\|\|\s*([\w$]+)\)\s*&&\s*\(([\w$]+)\s*\|=\s*([\w$]+)\.Composited\)]]

return {
    on_load = function() millennium.ready() end,
    on_unload = function() end,
    on_frontend_loaded = function() end,
    patches = {
        {
            file = [[chunk~[0-9a-f]+\.js]],
            find = match,
            transforms = {
                { match = match, replace = [[(\1||\2||]] .. wanted .. [[)&&(\3|=\4.Composited)]] },
            },
        },
    },
}
