-- =============================================
-- UwU Cat Café — Server Script (Order Management with JSON)
-- =============================================

local QBCore = exports['qb-core']:GetCoreObject()
local json = json or require('json')

-- Configuration
local STAFF_JOB = 'catcafe' -- Change this to your actual job name
local ORDERS_FILE = 'orders.json' -- File to save orders

-- Active orders storage
local activeOrders = {}
local orderIdCounter = 1

-- =============================================
-- HELPER FUNCTIONS
-- =============================================

-- Count table entries
local function tableCount(tbl)
    local count = 0
    for _ in pairs(tbl) do count = count + 1 end
    return count
end

-- =============================================
-- JSON FILE HANDLING
-- =============================================

-- Save orders to JSON file
local function SaveOrders()
    local data = {
        orders = activeOrders,
        nextId = orderIdCounter
    }
    local file = io.open(GetResourcePath(GetCurrentResourceName()) .. '/' .. ORDERS_FILE, 'w')
    if file then
        file:write(json.encode(data))
        file:close()
    end
end

-- Load orders from JSON file
local function LoadOrders()
    local file = io.open(GetResourcePath(GetCurrentResourceName()) .. '/' .. ORDERS_FILE, 'r')
    if file then
        local content = file:read('*all')
        file:close()
        if content and content ~= '' then
            local data = json.decode(content)
            if data then
                activeOrders = data.orders or {}
                orderIdCounter = data.nextId or 1
                print('^2[UwU Cat Café] Načteno ' .. tableCount(activeOrders) .. ' objednávek z JSON^0')
            end
        end
    else
        -- Create empty file
        SaveOrders()
    end
end

-- =============================================
-- STAFF PANEL REQUEST (from kitchen eye target)
-- =============================================

RegisterNetEvent('catcafeUI:requestStaffPanel', function()
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)

    if not Player then return end

    local job = Player.PlayerData.job
    if job and job.name == STAFF_JOB then
        -- Open staff panel for this staff member
        TriggerClientEvent('catcafeUI:openStaffPanel', src, activeOrders, false)
        print('^2[UwU Cat Café] Staff panel otevřen z kuchyně pro ' .. Player.PlayerData.charinfo.firstname .. '^0')
    else
        TriggerClientEvent('QBCore:Notify', src, 'Nejsi členem obsluhy UwU Café!', 'error')
    end
end)

-- =============================================
-- ORDER SUBMISSION (from customer)
-- =============================================

RegisterNetEvent('catcafeUI:submitOrder', function(orderData)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)

    if not Player then return end

    -- Generate order ID
    local orderId = orderIdCounter
    orderIdCounter = orderIdCounter + 1

    -- Add timestamp and status
    orderData.id = orderId
    orderData.timestamp = os.time()
    orderData.status = 'pending'
    orderData.source = src
    orderData.sourceName = Player.PlayerData.charinfo.firstname .. ' ' .. Player.PlayerData.charinfo.lastname

    -- Store order
    activeOrders[tostring(orderId)] = orderData

    -- Save to JSON
    SaveOrders()

    -- Send notification to ALL staff online (even off-duty, so they know)
    local staffCount = 0
    for _, playerId in ipairs(QBCore.Functions.GetPlayers()) do
        local staffPlayer = QBCore.Functions.GetPlayer(playerId)
        if staffPlayer then
            local job = staffPlayer.PlayerData.job
            if job and job.name == STAFF_JOB then
                staffCount = staffCount + 1

                -- Send notification to staff member
                TriggerClientEvent('catcafeUI:staffNotification', playerId, {
                    orderId = orderId,
                    name = orderData.name,
                    table = orderData.table,
                    total = orderData.total,
                    items = orderData.items
                })
            end
        end
    end

    -- Notify customer
    if staffCount == 0 then
        TriggerClientEvent('QBCore:Notify', src, 'Momentálně není žádná obsluha online! Zavolejte někoho.', 'error')
    else
        TriggerClientEvent('QBCore:Notify', src, 'Objednávka #' .. orderId .. ' odeslána obsluze!', 'success')
    end
end)

-- =============================================
-- STAFF COMMANDS
-- =============================================

-- Open staff panel (normal mode - closes on action)
RegisterCommand('catcafepanel', function(source)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return end

    local job = Player.PlayerData.job
    if job and job.name == STAFF_JOB then
        -- Send all active orders to staff member (normal mode)
        TriggerClientEvent('catcafeUI:openStaffPanel', source, activeOrders, false)
        print('^2[UwU Cat Café] Staff panel otevřen pro ' .. Player.PlayerData.charinfo.firstname .. '^0')
    else
        TriggerClientEvent('QBCore:Notify', source, 'Nejsi členem obsluhy UwU Café!', 'error')
    end
end, false)


-- Mark order as completed (vybaveno)
RegisterNetEvent('catcafeUI:completeOrder', function(orderId)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)

    if not Player then return end

    local job = Player.PlayerData.job
    if not (job and job.name == STAFF_JOB) then
        TriggerClientEvent('QBCore:Notify', src, 'Nemáš oprávnění!', 'error')
        return
    end

    local order = activeOrders[tostring(orderId)]
    if order then
        -- Notify customer
        if order.source then
            TriggerClientEvent('QBCore:Notify', order.source, 'Tvá objednávka #' .. orderId .. ' je připravena! (Vybaveno)', 'success')
        end

        -- Remove from active orders
        activeOrders[tostring(orderId)] = nil

        -- Save to JSON
        SaveOrders()

        -- Log
        print('^3[UwU Cat Café] Objednávka #' .. orderId .. ' vybavena^0')

        -- Notify staff
        TriggerClientEvent('QBCore:Notify', src, 'Objednávka #' .. orderId .. ' označena jako vybavená', 'success')
    end
end)

-- Cancel order (storno)
RegisterNetEvent('catcafeUI:cancelOrder', function(orderId)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)

    if not Player then return end

    local job = Player.PlayerData.job
    if not (job and job.name == STAFF_JOB) then
        TriggerClientEvent('QBCore:Notify', src, 'Nemáš oprávnění!', 'error')
        return
    end

    local order = activeOrders[tostring(orderId)]
    if order then
        -- Notify customer
        if order.source then
            TriggerClientEvent('QBCore:Notify', order.source, 'Tvá objednávka #' .. orderId .. ' byla stornována.', 'error')
        end

        -- Remove from active orders
        activeOrders[tostring(orderId)] = nil

        -- Save to JSON
        SaveOrders()

        -- Log
        print('^1[UwU Cat Café] Objednávka #' .. orderId .. ' stornována^0')

        -- Notify staff
        TriggerClientEvent('QBCore:Notify', src, 'Objednávka #' .. orderId .. ' stornována', 'error')
    end
end)

-- Admin command to view all orders
RegisterCommand('catcafeorders', function(source)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return end

    if QBCore.Functions.HasPermission(source, 'admin') or Player.PlayerData.job.name == STAFF_JOB then
        print('^2[UwU Cat Café] Aktivní objednávky:^0')
        local count = 0
        for id, order in pairs(activeOrders) do
            print('  #' .. id .. ' - ' .. order.name .. ' (Stůl ' .. order.table .. ') - $' .. order.total .. ' [' .. order.status .. ']')
            count = count + 1
        end
        if count == 0 then
            print('  Žádné aktivní objednávky')
        else
            print('  Celkem: ' .. count .. ' objednávek')
        end
    end
end, false)

-- Admin command to clear all orders
RegisterCommand('catcafeclear', function(source)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then return end

    if QBCore.Functions.HasPermission(source, 'admin') then
        activeOrders = {}
        orderIdCounter = 1
        SaveOrders()
        print('^1[UwU Cat Café] Všechny objednávky byly smazány^0')
        TriggerClientEvent('QBCore:Notify', source, 'Všechny objednávky smazány', 'success')
    end
end, false)

-- Get orders for staff panel
QBCore.Functions.CreateCallback('catcafeUI:getActiveOrders', function(source, cb)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then cb({}) return end

    local job = Player.PlayerData.job
    if job and job.name == STAFF_JOB then
        cb(activeOrders)
    else
        cb({})
    end
end)

-- =============================================
-- INITIALIZATION
-- =============================================

-- Load orders on server start
CreateThread(function()
    Wait(1000) -- Wait for server to fully start
    LoadOrders()
end)

print('^2[UwU Cat Café] Server script načten (s JSON ukládáním)^0')
