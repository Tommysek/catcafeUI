-- =============================================
-- UwU Cat Café — Client Script (Eye Target + NUI)
-- =============================================

local QBCore = exports['qb-core']:GetCoreObject()
local isMenuOpen = false

-- Config: Lokace UwU Cat Café (uprav podle potřeby)
local cafeLocations = {
    vector3(-583.94, -1061.04, 22.34),  -- Hlavní pult
    vector3(-571.5829, -1067.4259, 26.6805),  -- VIP
}

-- Otevření UI
local function OpenCafeMenu()
    if isMenuOpen then return end
    isMenuOpen = true

    -- Získání info o hráči
    local playerData = QBCore.Functions.GetPlayerData()
    local charName = playerData.charinfo.firstname .. ' ' .. playerData.charinfo.lastname

    -- NUI focus with mouse enabled but allowing game input to pass through
    -- This lets player see the game behind the transparent tablet
    SetNuiFocus(true, true)
    SendNUIMessage({
        action = 'openMenu',
        playerName = charName,
    })
end

-- Zavření UI (from NUI callback - don't send message back)
local function CloseCafeMenuInternal()
    isMenuOpen = false
    SetNuiFocus(false, false)
    SendNUIMessage({
        action = 'closeMenu'
    })
end

-- Zavření UI (public function)
local function CloseCafeMenu()
    if not isMenuOpen then return end
    CloseCafeMenuInternal()
end

-- NUI Callback: Zavřít menu (from button click)
RegisterNUICallback('closeMenu', function(_, cb)
    -- Only close if menu is open
    if isMenuOpen then
        isMenuOpen = false
        SetNuiFocus(false, false)
        -- Don't send message back to prevent recursion
    end
    cb('ok')
end)

-- NUI Callback: Objednávka odeslána
RegisterNUICallback('orderSubmitted', function(data, cb)
    -- Send order to server
    TriggerServerEvent('catcafeUI:submitOrder', data)

    cb('ok')
end)

-- =============================================
-- STAFF NOTIFICATIONS
-- =============================================

-- Staff notification (top right)
RegisterNetEvent('catcafeUI:staffNotification', function(orderData)
    -- Show notification at top right
    QBCore.Functions.Notify(
        'Nová objednávka #' .. orderData.orderId .. ' - ' .. orderData.name .. ' (Stůl ' .. orderData.table .. ') - $' .. orderData.total,
        'success',
        5000
    )

    -- Also show a persistent notification using ox_lib if available
    if exports.ox_lib then
        exports.ox_lib:notify({
            title = 'UwU Cat Café - Nová objednávka!',
            description = orderData.name .. ' - Stůl ' .. orderData.table .. ' - $' .. orderData.total,
            type = 'success',
            position = 'top-right',
            duration = 8000
        })
    end
end)

-- Staff panel open
RegisterNetEvent('catcafeUI:openStaffPanel', function(orders, isPermanent)
    -- Convert orders table to array for NUI
    local ordersArray = {}
    for id, order in pairs(orders) do
        table.insert(ordersArray, order)
    end

    -- Sort by timestamp (newest first)
    table.sort(ordersArray, function(a, b) return a.timestamp > b.timestamp end)

    -- Open staff panel NUI (hide tablet, show only staff panel)
    SetNuiFocus(true, true)
    SendNUIMessage({
        action = 'openStaffPanel',
        orders = ordersArray,
        hideTablet = true,  -- Hide main tablet menu
        permanent = isPermanent or false  -- true for /catcafeorders, false for /catcafepanel
    })
end)

-- Order completed notification
RegisterNetEvent('catcafeUI:orderCompleted', function(orderId)
    QBCore.Functions.Notify('Objednávka #' .. orderId .. ' dokončena', 'success')
end)

-- Close staff panel
RegisterNUICallback('closeStaffPanel', function(_, cb)
    SetNuiFocus(false, false)
    cb('ok')
end)

-- Mark order as completed
RegisterNUICallback('completeOrder', function(data, cb)
    TriggerServerEvent('catcafeUI:completeOrder', data.orderId)
    cb('ok')
end)

-- Cancel order
RegisterNUICallback('cancelOrder', function(data, cb)
    TriggerServerEvent('catcafeUI:cancelOrder', data.orderId)
    cb('ok')
end)

-- Key handler pro ESC (works even with NUI focus)
CreateThread(function()
    while true do
        Wait(0)
        if isMenuOpen then
            -- Disable ESC key in game (so it doesn't open pause menu)
            DisableControlAction(0, 322, true)
            -- Check if ESC was just pressed using disabled control check
            if IsDisabledControlJustReleased(0, 322) then -- ESC
                print('ESC pressed, closing menu')
                CloseCafeMenu()
            end
        end
    end
end)

-- =============================================
-- OX TARGET / EYE TARGET
-- =============================================

CreateThread(function()
    -- Počkat na načtení ox_target
    Wait(1000)

    -- Vytvoření target zón pro UwU Café (pro zákazníky)
    for i, loc in ipairs(cafeLocations) do
        exports.ox_target:addBoxZone({
            coords = loc,
            size = vec3(2.0, 2.0, 2.0),
            rotation = 0.0,
            debug = false,
            drawSprite = true,
            options = {
                {
                    name = 'uwu_cafe_order_' .. i,
                    icon = 'fa-solid fa-book-open',
                    label = 'Prohlédnout menu',
                    onSelect = function()
                        OpenCafeMenu()
                    end,
                    distance = 2.5,
                },
            }
        })
    end

    -- Kitchen target for staff only - to view orders panel
    exports.ox_target:addBoxZone({
        coords = vector3(-587.7460, -1059.4617, 23.2876), -- Kitchen counter location
        size = vec3(2.0, 2.0, 2.0),
        rotation = 325.8680,
        debug = false,
        drawSprite = true,
        options = {
            {
                name = 'uwu_cafe_kitchen_orders',
                icon = 'fa-solid fa-clipboard-list',
                label = 'Zobrazit objednávky',
                onSelect = function()
                    -- Trigger server to open staff panel
                    TriggerServerEvent('catcafeUI:requestStaffPanel')
                end,
                distance = 2.5,
                groups = { ['catcafe'] = 0 } -- Only for catcafe job
            },
        }
    })

end)

-- =============================================
-- Příkaz pro testování (pro adminy/dev)
-- =============================================

RegisterCommand('uwucafe', function()
    OpenCafeMenu()
end, false)

RegisterCommand('uwucafeclose', function()
    CloseCafeMenu()
end, false)
