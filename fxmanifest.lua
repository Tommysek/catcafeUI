fx_version 'cerulean'
game 'gta5'

lua54 'yes'

version '1.0.3'
author 'FXR'
description 'UwU Cat Café - Interactive tablet menu for ordering food and drinks with staff order management system'
repository 'https://github.com/Tommysek'

ui_page 'index.html'

shared_scripts {
    '@ox_lib/init.lua',
    '@qb-core/import.lua',
}

client_scripts {
    'client.lua',
}

server_scripts {
    'server.lua',
}

files {
    'index.html',
    'style.css',
    'app.js',
}
