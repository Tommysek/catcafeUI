/* =============================================
   UwU Cat Café — Menu Logic & Discord Webhook
   ============================================= */

const WEBHOOK_URL = 'https://discord.com/api/webhooks/1500487096044097546/68K3J8uASEPvRoUxxJLwxdH-6QWYYIDAdfw38TQGcYaliuub2Xu55HPnEl0w_rI1EB8G';

/* ── FiveM NUI Communication ───────────────── */
let isFiveM = false;
let playerName = '';
let isStaffMode = false;  // Only true when opened via /catcafepanel or /catcafeorders

// Listen for messages from FiveM client
window.addEventListener('message', function(event) {
    const data = event.data;

    if (data.action === 'openMenu') {
        isFiveM = true;
        isStaffMode = false;  // Customer mode
        playerName = data.playerName || '';
        document.body.style.display = 'block';

        // Show tablet for customer
        const tabletFrame = document.querySelector('.tablet-frame');
        if (tabletFrame) {
            tabletFrame.style.display = '';
        }

        // Hide staff panel (customer should not see it)
        const staffPanel = document.getElementById('staffPanel');
        if (staffPanel) {
            staffPanel.style.setProperty('display', 'none', 'important');
            staffPanel.style.visibility = 'hidden';
            staffPanel.style.opacity = '0';
        }

        // Auto-fill player name if available
        if (playerName && document.getElementById('customerName')) {
            document.getElementById('customerName').value = playerName;
        }
    }

    if (data.action === 'closeMenu') {
        document.body.style.display = 'none';
        resetOrder();
    }
});

// Store native FiveM function reference BEFORE defining our helper
const nativeGetParentResourceName = window.GetParentResourceName;

// Helper for FiveM resource name
function getResourceName() {
    if (typeof nativeGetParentResourceName === 'function') {
        return nativeGetParentResourceName();
    }
    return 'catcafeUI';
}

// Close menu function for FiveM
function closeMenu() {
    console.log('closeMenu called, isFiveM:', isFiveM);

    // Hide UI immediately
    document.body.style.display = 'none';
    resetOrder();

    if (isFiveM) {
        const resourceName = getResourceName();
        console.log('Resource name:', resourceName);
        fetch('https://' + resourceName + '/closeMenu', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({})
        }).then(() => {
            console.log('Close menu request sent');
        }).catch(err => {
            console.error('Error closing menu:', err);
        });
    }
}

// Expose closeMenu to window for HTML onclick
window.closeMenu = closeMenu;

/* ── State ────────────────────────────────── */
const cart = {}; /* { [itemId]: { name, price, qty, emoji, category } } */

/* ── Quantity change ──────────────────────── */
function changeQty(btn, delta) {
  const card  = btn.closest('.menu-card');
  const id    = card.dataset.id;
  const qtyEl = card.querySelector('.qty-val');
  const minusBtn = card.querySelector('.qty-btn.minus');
  const plusBtn = card.querySelector('.qty-btn.plus');

  const current = cart[id] ? cart[id].qty : 0;
  const newQty  = Math.max(0, current + delta);

  if (newQty === 0) {
    delete cart[id];
    card.classList.remove('selected');
    // Hide minus and quantity when 0
    minusBtn.classList.remove('visible');
    qtyEl.classList.remove('visible');
  } else {
    cart[id] = {
      name:     card.dataset.name,
      price:    parseInt(card.dataset.price, 10),
      category: card.dataset.category,
      emoji:    card.dataset.emoji,
      qty:      newQty
    };
    card.classList.add('selected');
    // Show minus and quantity when > 0
    minusBtn.classList.add('visible');
    qtyEl.classList.add('visible');
  }

  qtyEl.textContent = newQty;

  renderOrder();
}

/* ── Render order summary ─────────────────── */
function renderOrder() {
  const items       = Object.values(cart);
  const orderList   = document.getElementById('orderList');
  const orderEmpty  = document.getElementById('orderEmpty');
  const totalRow    = document.getElementById('orderTotalRow');
  const totalVal    = document.getElementById('orderTotal');
  const submitBtn   = document.getElementById('submitBtn');

  if (items.length === 0) {
    orderList.innerHTML  = '';
    orderEmpty.style.display  = 'block';
    totalRow.style.display    = 'none';
    submitBtn.disabled        = true;
    return;
  }

  orderEmpty.style.display = 'none';
  totalRow.style.display   = 'flex';
  submitBtn.disabled       = false;

  let total = 0;
  orderList.innerHTML = items.map(item => {
    const lineTotal = item.price * item.qty;
    total += lineTotal;
    return `
      <div class="order-line">
        <span class="order-line-qty">×${item.qty}</span>
        <span class="order-line-name">${item.emoji} ${item.name}</span>
        <span class="order-line-price">$${lineTotal.toLocaleString('en-US')}</span>
      </div>`;
  }).join('');

  totalVal.textContent = '$' + total.toLocaleString('en-US');
}

/* ── Submit order ─────────────────────────── */
async function submitOrder() {
  const name    = document.getElementById('customerName').value.trim();
  const table   = document.getElementById('tableNumber').value.trim();
  const note    = document.getElementById('orderNote').value.trim();
  const items   = Object.values(cart);

  if (!name)         return showToast('⚠️ Zadej prosím své jméno!', true);
  if (!table)        return showToast('⚠️ Zadej číslo stolu!', true);
  if (!items.length) return showToast('⚠️ Košík je prázdný!', true);

  const btn      = document.getElementById('submitBtn');
  const icon     = document.getElementById('submitIcon');
  const textEl   = document.getElementById('submitText');

  btn.disabled   = true;
  icon.textContent = '⏳';
  textEl.textContent = 'Odesílám...';

  /* Build Discord embed */
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const now   = new Date();
  const timeStr = now.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });

  /* Group by category */
  const drinks = items.filter(i => i.category === 'Nápoje');
  const food   = items.filter(i => i.category === 'Jídlo');

  const fields = [];

  if (drinks.length) {
    fields.push({
      name:   '☕ Nápoje',
      value:  drinks.map(i => `${i.emoji} **${i.name}** ×${i.qty} — $${(i.price * i.qty).toLocaleString('en-US')}`).join('\n'),
      inline: false
    });
  }

  if (food.length) {
    fields.push({
      name:   '🍰 Jídlo & Dezerty',
      value:  food.map(i => `${i.emoji} **${i.name}** ×${i.qty} — $${(i.price * i.qty).toLocaleString('en-US')}`).join('\n'),
      inline: false
    });
  }

  if (note) {
    fields.push({
      name:   '📝 Poznámka',
      value:  note,
      inline: false
    });
  }

  fields.push({
    name:   '💰 Celková cena',
    value:  `**$${total.toLocaleString('en-US')}**`,
    inline: true
  });

  fields.push({
    name:   '🕐 Čas objednávky',
    value:  timeStr,
    inline: true
  });

  const payload = {
    username:   'UwU Cat Café 🐱',
    avatar_url: 'https://cdn.discordapp.com/attachments/1234567890/cat_cafe_icon.png',
    embeds: [{
      title:       `🛎️ Nová objednávka — Stůl ${table}`,
      description: `👤 **${name}** si právě objednali z menu!`,
      color:       0xf9a8c9,
      fields:      fields,
      footer: {
        text: `UwU Cat Café · Los Santos · FiveM RP`
      },
      timestamp: now.toISOString()
    }]
  };

  // Send directly to FiveM server (no Discord webhook needed)
  if (isFiveM) {
    try {
        const res = await fetch('https://' + getResourceName() + '/orderSubmitted', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=UTF-8' },
            body: JSON.stringify({
                name: name,
                table: table,
                total: total,
                items: items,
                note: note
            })
        });

        if (!res.ok) {
            throw new Error('Server error');
        }

        showToast('✅ Objednávka odeslána obsluze!');
        resetOrder();

    } catch (err) {
        console.error('Server error:', err);
        showToast('❌ Chyba serveru, zkus to znovu', true);
        btn.disabled = false;
        icon.textContent = '📨';
        textEl.textContent = 'Odeslat objednávku obsluze';
    }
  } else {
    // Browser testing
    showToast('✅ Objednávka odeslána obsluze! (test)');
    resetOrder();
  }
}

/* ── Reset after successful order ────────── */
function resetOrder() {
  Object.keys(cart).forEach(id => delete cart[id]);

  document.querySelectorAll('.menu-card').forEach(card => {
    card.classList.remove('selected');
    card.querySelector('.qty-val').textContent = '0';
    card.querySelector('.qty-btn.minus').disabled = true;
  });

  document.getElementById('customerName').value = '';
  document.getElementById('tableNumber').value  = '';
  document.getElementById('orderNote').value    = '';

  document.getElementById('submitIcon').textContent  = '📨';
  document.getElementById('submitText').textContent  = 'Odeslat objednávku obsluze';

  renderOrder();
}

/* ── Toast ────────────────────────────────── */
let toastTimer = null;

function showToast(message, isError = false) {
  const toast   = document.getElementById('toast');
  const textEl  = document.getElementById('toastText');

  textEl.textContent = message;
  toast.classList.add('show');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
}

/* ── Init: disable all minus buttons ─────── */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.qty-btn.minus').forEach(btn => {
    btn.disabled = true;
  });

  // Bind close button directly
  const closeBtn = document.getElementById('closeBtn');
  if (closeBtn) {
    closeBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      console.log('Close button clicked');
      closeMenu();
      return false;
    });
  }

  // Hide body by default (for FiveM NUI) - will be shown by message from client
  // Always hide on load - even in browser for testing, use /uwucafe command
  document.body.style.display = 'none';
  document.body.style.visibility = 'visible';
  document.body.style.opacity = '1';

  // Ensure staff panel is HIDDEN for customers (only staff can see it)
  const staffPanel = document.getElementById('staffPanel');
  if (staffPanel) {
    staffPanel.style.setProperty('display', 'none', 'important');
    staffPanel.style.visibility = 'hidden';
    staffPanel.style.opacity = '0';
  }

  // Bind staff close button
  const staffCloseBtn = document.getElementById('staffCloseBtn');
  if (staffCloseBtn) {
    staffCloseBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      closeStaffPanel();
      return false;
    });
  }
});

// ESC key handler to close menu
window.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        // Check if staff panel is open
        const staffPanel = document.getElementById('staffPanel');
        if (staffPanel && staffPanel.style.display !== 'none') {
            closeStaffPanel();
        } else {
            closeMenu();
        }
    }
});

/* ── Staff Panel Functions ───────────────── */
let staffOrders = [];
let isPermanentPanel = false;

function openStaffPanel(orders, permanent) {
    const panel = document.getElementById('staffPanel');
    const empty = document.getElementById('staffEmpty');
    const ordersContainer = document.getElementById('staffOrders');

    // Convert object to array if needed
    if (orders && !Array.isArray(orders)) {
        const arr = [];
        for (const key in orders) {
            arr.push(orders[key]);
        }
        staffOrders = arr;
    } else {
        staffOrders = orders || [];
    }

    // Sort by timestamp (newest first)
    staffOrders.sort((a, b) => b.timestamp - a.timestamp);

    // Set permanent mode
    isPermanentPanel = permanent || false;

    // Show panel
    panel.style.display = 'flex';
    panel.style.opacity = '1';
    panel.style.visibility = 'visible';
    console.log('Panel shown, display:', panel.style.display);

    // Render orders
    if (staffOrders.length === 0) {
        empty.style.display = 'block';
        ordersContainer.innerHTML = '';
    } else {
        empty.style.display = 'none';
        ordersContainer.innerHTML = staffOrders.map(order => renderStaffOrder(order)).join('');

        // Bind complete buttons
        ordersContainer.querySelectorAll('.staff-order-complete').forEach(btn => {
            btn.addEventListener('click', function() {
                const orderId = parseInt(this.dataset.orderId);
                completeOrder(orderId);
            });
        });

        // Bind cancel buttons
        ordersContainer.querySelectorAll('.staff-order-cancel').forEach(btn => {
            btn.addEventListener('click', function() {
                const orderId = parseInt(this.dataset.orderId);
                cancelOrder(orderId);
            });
        });
    }
}

function renderStaffOrder(order) {
    const time = new Date(order.timestamp * 1000).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });

    const itemsList = order.items.map(item =>
        `<div class="staff-order-item">${item.emoji} ${item.name} ×${item.qty}</div>`
    ).join('');

    return `
        <div class="staff-order" data-order-id="${order.id}">
            <div class="staff-order-header">
                <span class="staff-order-id">#${order.id}</span>
                <span class="staff-order-time">${time}</span>
            </div>
            <div class="staff-order-info">
                <div class="staff-order-name">${order.name}</div>
                <div class="staff-order-table">Stůl: ${order.table}</div>
            </div>
            <div class="staff-order-items">
                ${itemsList}
            </div>
            <div class="staff-order-total">
                <span class="staff-order-total-label">Celkem</span>
                <span class="staff-order-total-value">$${order.total.toLocaleString('en-US')}</span>
            </div>
            <div class="staff-order-actions">
                <button class="staff-order-complete" data-order-id="${order.id}">
                    ✅ Vybaveno
                </button>
                <button class="staff-order-cancel" data-order-id="${order.id}">
                    ❌ Storno
                </button>
            </div>
        </div>
    `;
}

function completeOrder(orderId) {
    // Send to server
    fetch('https://' + getResourceName() + '/completeOrder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ orderId: orderId })
    });

    // Remove from UI
    const orderEl = document.querySelector(`.staff-order[data-order-id="${orderId}"]`);
    if (orderEl) {
        orderEl.style.opacity = '0';
        orderEl.style.transform = 'scale(0.9)';
        setTimeout(() => {
            orderEl.remove();

            // Check if empty
            const ordersContainer = document.getElementById('staffOrders');
            const empty = document.getElementById('staffEmpty');
            if (ordersContainer.children.length === 0) {
                empty.style.display = 'block';
            }
        }, 200);
    }

    // In normal mode, close panel if no more orders
    if (!isPermanentPanel) {
        const remainingOrders = document.querySelectorAll('.staff-order');
        if (remainingOrders.length <= 1) { // 1 because we just removed it
            setTimeout(() => {
                closeStaffPanel();
            }, 500);
        }
    }
}

function cancelOrder(orderId) {
    // Send to server
    fetch('https://' + getResourceName() + '/cancelOrder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ orderId: orderId })
    });

    // Remove from UI
    const orderEl = document.querySelector(`.staff-order[data-order-id="${orderId}"]`);
    if (orderEl) {
        orderEl.style.opacity = '0';
        orderEl.style.transform = 'scale(0.9)';
        setTimeout(() => {
            orderEl.remove();

            // Check if empty
            const ordersContainer = document.getElementById('staffOrders');
            const empty = document.getElementById('staffEmpty');
            if (ordersContainer.children.length === 0) {
                empty.style.display = 'block';
            }

            // Always close panel after cancel to prevent getting stuck
            setTimeout(() => {
                closeStaffPanel();
            }, 300);
        }, 200);
    }
}

function closeStaffPanel() {
    const panel = document.getElementById('staffPanel');
    panel.style.display = 'none';

    // Also hide body to close everything
    document.body.style.display = 'none';

    // Show tablet again for next time (reset)
    const tabletFrame = document.querySelector('.tablet-frame');
    if (tabletFrame) {
        tabletFrame.style.display = '';
    }

    // Notify FiveM
    fetch('https://' + getResourceName() + '/closeStaffPanel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({})
    });
}

// Expose to window
window.closeStaffPanel = closeStaffPanel;
window.openStaffPanel = openStaffPanel;
window.cancelOrder = cancelOrder;

// Listen for staff panel messages from FiveM
window.addEventListener('message', function(event) {
    const data = event.data;
    console.log('NUI message received:', data);

    if (data.action === 'openStaffPanel') {
        isFiveM = true;
        isStaffMode = true;  // Staff mode - only staff can see this
        document.body.style.display = 'block';
        console.log('Opening staff panel, orders:', data.orders, 'permanent:', data.permanent);

        // Hide tablet (staff only sees the panel)
        const tabletFrame = document.querySelector('.tablet-frame');
        if (tabletFrame) {
            tabletFrame.style.display = 'none';
        }

        openStaffPanel(data.orders, data.permanent);
    }
});
