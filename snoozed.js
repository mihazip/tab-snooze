// Load and display snoozed tabs
document.addEventListener('DOMContentLoaded', async () => {
  await loadSnoozedTabs();

  // Refresh every 30 seconds
  setInterval(loadSnoozedTabs, 30000);
});

async function loadSnoozedTabs() {
  try {
    const response = await browser.runtime.sendMessage({ action: 'getSnoozedTabs' });
    const snoozedTabs = response || {};

    displaySnoozedTabs(snoozedTabs);
  } catch (error) {
    console.error('Error loading snoozed tabs:', error);
  }
}

function displaySnoozedTabs(snoozedTabs) {
  const onetimeContainer = document.getElementById('onetime-container');
  const recurringContainer = document.getElementById('recurring-container');
  const tabsArray = Object.values(snoozedTabs);

  // Separate one-time and recurring tabs
  const onetimeTabs = tabsArray.filter(tab => !tab.recurring);
  const recurringTabs = tabsArray.filter(tab => tab.recurring);

  // Update stats
  const now = new Date();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const todayCount = tabsArray.filter(tab => tab.snoozeTime <= endOfDay.getTime()).length;

  document.getElementById('onetime-count').textContent = onetimeTabs.length;
  document.getElementById('recurring-count').textContent = recurringTabs.length;
  document.getElementById('today-count').textContent = todayCount;

  // Display one-time tabs
  if (onetimeTabs.length === 0) {
    onetimeContainer.replaceChildren(createEmptySection('No one-time snoozes scheduled'));
  } else {
    // Sort by snooze time (earliest first)
    onetimeTabs.sort((a, b) => a.snoozeTime - b.snoozeTime);
    const list = document.createElement('div');
    list.className = 'snoozed-list';
    onetimeTabs.forEach(tab => list.appendChild(createOnetimeTabItem(tab)));
    onetimeContainer.replaceChildren(list);
  }

  // Display recurring tabs
  if (recurringTabs.length === 0) {
    recurringContainer.replaceChildren(createEmptySection('No recurring tabs scheduled'));
  } else {
    // Sort by snooze time (earliest first)
    recurringTabs.sort((a, b) => a.snoozeTime - b.snoozeTime);
    const list = document.createElement('div');
    list.className = 'snoozed-list';
    recurringTabs.forEach(tab => list.appendChild(createRecurringTabItem(tab)));
    recurringContainer.replaceChildren(list);
  }
}

// Make an element with a class name and optional text
function createElementWithText(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createEmptySection(message) {
  return createElementWithText('div', 'empty-section', message);
}

// Make the favicon image and its fallback. Tab data is untrusted, so use DOM properties only.
function createFavicon(tab) {
  const fragment = document.createDocumentFragment();

  if (tab.favIconUrl) {
    const img = document.createElement('img');
    img.className = 'favicon';
    img.src = tab.favIconUrl;

    const placeholder = createElementWithText('div', 'favicon-placeholder', '🌐');
    placeholder.style.display = 'none';

    // If the image fails to load, hide it and show the placeholder
    img.addEventListener('error', () => {
      img.style.display = 'none';
      placeholder.style.display = 'flex';
    });

    fragment.append(img, placeholder);
  } else {
    fragment.appendChild(createElementWithText('div', 'favicon-placeholder', '🌐'));
  }

  return fragment;
}

// Make the "Open Now" and delete buttons. The ids stay the same as before.
function createActions(tab, deleteLabel, onDelete) {
  const openBtn = createElementWithText('button', 'action-btn open-now-btn', 'Open Now');
  openBtn.id = `open-${tab.id}`;
  openBtn.addEventListener('click', () => openNow(tab.id));

  const deleteBtn = createElementWithText('button', 'action-btn delete-btn', deleteLabel);
  deleteBtn.id = `delete-${tab.id}`;
  deleteBtn.addEventListener('click', onDelete);

  const actions = createElementWithText('div', 'actions');
  actions.append(openBtn, deleteBtn);
  return actions;
}

function createOnetimeTabItem(tab) {
  const snoozeDate = new Date(tab.snoozeTime);
  const now = Date.now();
  const timeUntil = getTimeUntil(now, tab.snoozeTime);

  const tabInfo = createElementWithText('div', 'tab-info');
  tabInfo.append(
    createElementWithText('div', 'tab-title', tab.title),
    createElementWithText('div', 'tab-url', tab.url)
  );

  const snoozeInfo = createElementWithText('div', 'snooze-info');
  snoozeInfo.append(
    createElementWithText('div', 'snooze-time', timeUntil),
    createElementWithText('div', 'snooze-date', snoozeDate.toLocaleString())
  );

  const item = createElementWithText('div', 'snoozed-item');
  item.append(
    createFavicon(tab),
    tabInfo,
    snoozeInfo,
    createActions(tab, 'Delete', () => deleteSnooze(tab.id))
  );
  return item;
}

function createRecurringTabItem(tab) {
  const snoozeDate = new Date(tab.snoozeTime);
  const now = Date.now();
  const timeUntil = getTimeUntil(now, tab.snoozeTime);
  const pattern = tab.recurrencePattern;

  // Generate recurrence description
  let recurrenceDesc = `Repeats ${pattern.frequency}`;
  if (pattern.frequency === 'weekly' && pattern.daysOfWeek) {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const days = pattern.daysOfWeek.map(d => dayNames[d]).join(', ');
    recurrenceDesc += ` on ${days}`;
  } else if (pattern.frequency === 'monthly' && pattern.dayOfMonth) {
    recurrenceDesc += ` on day ${pattern.dayOfMonth}`;
  } else if (pattern.frequency === 'yearly' && pattern.month !== undefined && pattern.dayOfMonth) {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    recurrenceDesc += ` on ${monthNames[pattern.month]} ${pattern.dayOfMonth}`;
  }

  // Format time
  const timeStr = snoozeDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  recurrenceDesc += ` at ${timeStr}`;

  const titleDiv = createElementWithText('div', 'tab-title');
  titleDiv.append(
    tab.title,
    ' ',
    createElementWithText('span', 'recurring-badge', `🔄 ${capitalizeFirst(pattern.frequency)}`)
  );

  const tabInfo = createElementWithText('div', 'tab-info');
  tabInfo.append(
    titleDiv,
    createElementWithText('div', 'tab-url', tab.url),
    createElementWithText('div', 'recurring-info', recurrenceDesc)
  );

  // End date info
  if (pattern.endDate) {
    const endDate = new Date(pattern.endDate);
    tabInfo.appendChild(createElementWithText('div', 'recurring-info', `Ends: ${endDate.toLocaleDateString()}`));
  }

  const snoozeInfo = createElementWithText('div', 'snooze-info');
  snoozeInfo.append(
    createElementWithText('div', 'snooze-time', timeUntil),
    createElementWithText('div', 'snooze-date', `Next: ${snoozeDate.toLocaleString()}`)
  );

  const item = createElementWithText('div', 'snoozed-item recurring-item');
  item.append(
    createFavicon(tab),
    tabInfo,
    snoozeInfo,
    createActions(tab, 'Stop Series', () => deleteRecurringSeries(tab))
  );
  return item;
}

function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function getTimeUntil(now, future) {
  const diff = future - now;

  if (diff < 0) {
    return 'Overdue';
  }

  const minutes = Math.floor(diff / 1000 / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    return `in ${days} day${days !== 1 ? 's' : ''}`;
  } else if (hours > 0) {
    return `in ${hours} hour${hours !== 1 ? 's' : ''}`;
  } else if (minutes > 0) {
    return `in ${minutes} minute${minutes !== 1 ? 's' : ''}`;
  } else {
    return 'in less than a minute';
  }
}

async function openNow(snoozeId) {
  try {
    await browser.runtime.sendMessage({
      action: 'unsnoozeTab',
      snoozeId: snoozeId
    });

    // Reload the list
    await loadSnoozedTabs();
  } catch (error) {
    console.error('Error opening tab:', error);
  }
}

async function deleteSnooze(snoozeId) {
  if (!confirm('Are you sure you want to delete this snoozed tab?')) {
    return;
  }

  try {
    await browser.runtime.sendMessage({
      action: 'deleteSnooze',
      snoozeId: snoozeId
    });

    // Reload the list
    await loadSnoozedTabs();
  } catch (error) {
    console.error('Error deleting snooze:', error);
  }
}

async function deleteRecurringSeries(tab) {
  const message = `Are you sure you want to stop this recurring tab?\n\n"${tab.title}"\n\nThis will cancel all future occurrences.`;
  
  if (!confirm(message)) {
    return;
  }

  try {
    await browser.runtime.sendMessage({
      action: 'deleteSnooze',
      snoozeId: tab.id
    });

    // Reload the list
    await loadSnoozedTabs();
  } catch (error) {
    console.error('Error deleting recurring series:', error);
  }
}
