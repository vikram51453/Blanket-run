/**
 * ============================================================================
 * BLANKET RUN - Shared Registration Forms & Account Creation Logic
 * ----------------------------------------------------------------------------
 * Reused across public Create Account (register.html) and Admin Dashboard
 * (Add User, Add Centre, Add Shelter) to guarantee identical fields,
 * validations, and data structures.
 * ============================================================================
 */

window.BlanketRunRegistration = (function () {
  const ACCOUNT_TYPE_LABELS = {
    donor: 'Donor',
    volunteer: 'Volunteer',
    shelter: 'Shelter Coordinator',
    centre: 'Collection Centre Manager'
  };

  function generateUniqueId(prefix, existingList) {
    let id = window.BlanketRunApp.generateId(prefix);
    while (existingList.some(item => item.id === id)) {
      id = window.BlanketRunApp.generateId(prefix);
    }
    return id;
  }

  function renderFormHtml({ initialType = '', lockType = false }) {
    return `
      <div class="form-grid" data-reg-scope>
        ${lockType ? `<input type="hidden" data-f="accountType" value="${initialType}" />` : `
        <div class="form-group full-width">
          <label class="form-label">Account Type <span class="required">*</span></label>
          <select class="form-control" data-f="accountType" required>
            <option value="">Select an account type</option>
            <option value="donor" ${initialType === 'donor' ? 'selected' : ''}>Donor</option>
            <option value="volunteer" ${initialType === 'volunteer' ? 'selected' : ''}>Volunteer</option>
            <option value="shelter" ${initialType === 'shelter' ? 'selected' : ''}>Shelter Coordinator</option>
            <option value="centre" ${initialType === 'centre' ? 'selected' : ''}>Collection Centre Manager</option>
          </select>
        </div>`}

        <!-- Collection Centre Information -->
        <div class="form-group full-width hidden" data-section="centre">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--royal-600);margin-top:4px;">Collection Centre Information</div>
        </div>
        <div class="form-group full-width hidden" data-section="centre">
          <label class="form-label">Collection Centre Name <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="centreName" placeholder="Enter collection centre name" />
        </div>
        <div class="form-group full-width hidden" data-section="centre">
          <label class="form-label">Centre Address <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="centreAddress" placeholder="Enter complete street address" />
        </div>
        <div class="form-group hidden" data-section="centre">
          <label class="form-label">City <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="centreCity" placeholder="Enter city" />
        </div>
        <div class="form-group hidden" data-section="centre">
          <label class="form-label">State <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="centreState" placeholder="Enter state" />
        </div>
        <div class="form-group hidden" data-section="centre">
          <label class="form-label">PIN Code <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="centrePin" placeholder="Enter PIN code" />
        </div>
        <div class="form-group hidden" data-section="centre">
          <label class="form-label">Contact Number <span class="required">*</span></label>
          <input class="form-control" type="tel" data-f="centreContact" placeholder="Enter centre contact number" />
        </div>
        <div class="form-group full-width hidden" data-section="centre">
          <label class="form-label">Total Storage Capacity <span class="required">*</span></label>
          <input class="form-control" type="number" data-f="centreCapacity" min="1" placeholder="Enter total storage capacity" />
        </div>

        <!-- Shelter Information -->
        <div class="form-group full-width hidden" data-section="shelter">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--royal-600);margin-top:4px;">Shelter Information</div>
        </div>
        <div class="form-group hidden" data-section="shelter">
          <label class="form-label">Shelter Name <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="shelterName" placeholder="Enter shelter name" />
        </div>
        <div class="form-group hidden" data-section="shelter">
          <label class="form-label">Shelter Type <span class="required">*</span></label>
          <select class="form-control" data-f="shelterType">
            <option value="">Select shelter type</option>
            <option value="Night Shelter">Night Shelter</option>
            <option value="Elderly Care Home">Elderly Care Home</option>
            <option value="Women & Children Shelter">Women &amp; Children Shelter</option>
            <option value="Community Relief Shelter">Community Relief Shelter</option>
          </select>
        </div>
        <div class="form-group full-width hidden" data-section="shelter">
          <label class="form-label">Complete Address <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="shelterAddress" placeholder="Enter complete address" />
        </div>
        <div class="form-group hidden" data-section="shelter">
          <label class="form-label">City <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="shelterCity" placeholder="Enter city" />
        </div>
        <div class="form-group hidden" data-section="shelter">
          <label class="form-label">State <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="shelterState" placeholder="Enter state" />
        </div>
        <div class="form-group hidden" data-section="shelter">
          <label class="form-label">PIN Code <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="shelterPin" placeholder="Enter PIN code" />
        </div>
        <div class="form-group hidden" data-section="shelter">
          <label class="form-label">Contact Number <span class="required">*</span></label>
          <input class="form-control" type="tel" data-f="shelterContact" placeholder="Enter shelter contact number" />
        </div>
        <div class="form-group full-width hidden" data-section="shelter">
          <label class="form-label">Shelter Capacity <span class="required">*</span></label>
          <input class="form-control" type="number" data-f="shelterCapacity" min="1" placeholder="Enter resident capacity" />
        </div>

        <!-- Account Holder Details -->
        <div class="form-group full-width hidden" data-section="account-heading">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--royal-600);margin-top:4px;" data-f="accountHeadingText">Account Information</div>
        </div>

        <div class="form-group full-width">
          <label class="form-label" data-f="nameLabel">Full Name <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="name" placeholder="Enter full name" required />
        </div>

        <div class="form-group">
          <label class="form-label">Email Address <span class="required">*</span></label>
          <input class="form-control" type="email" data-f="email" placeholder="Enter email address" required />
        </div>

        <div class="form-group">
          <label class="form-label">Phone Number <span class="required">*</span></label>
          <input class="form-control" type="tel" data-f="phone" placeholder="Enter phone number" required />
        </div>

        <div class="form-group hidden" data-section="general-city">
          <label class="form-label">City <span class="required">*</span></label>
          <input class="form-control" type="text" data-f="city" placeholder="Enter city" />
        </div>

        <div class="form-group hidden" data-section="volunteer">
          <label class="form-label">Vehicle / Transport Type</label>
          <input class="form-control" type="text" data-f="vehicle" placeholder="Enter vehicle type (e.g. Van, Car, Two-Wheeler)" />
        </div>

        <div class="form-group">
          <label class="form-label">Password <span class="required">*</span></label>
          <input class="form-control" type="password" data-f="password" placeholder="Minimum 6 characters" required />
        </div>

        <div class="form-group">
          <label class="form-label">Confirm Password <span class="required">*</span></label>
          <input class="form-control" type="password" data-f="confirmPassword" placeholder="Re-enter password" required />
        </div>
      </div>
      <div class="form-error mt-3" data-f="errorBox"></div>
    `;
  }

  function bindDynamicFields(container) {
    const typeEl = container.querySelector('[data-f="accountType"]');
    const nameLabel = container.querySelector('[data-f="nameLabel"]');
    const nameInput = container.querySelector('[data-f="name"]');
    const headingText = container.querySelector('[data-f="accountHeadingText"]');

    function updateVisibility() {
      const val = typeEl ? typeEl.value : '';
      container.querySelectorAll('[data-section="centre"]').forEach(el => el.classList.toggle('hidden', val !== 'centre'));
      container.querySelectorAll('[data-section="shelter"]').forEach(el => el.classList.toggle('hidden', val !== 'shelter'));
      container.querySelectorAll('[data-section="volunteer"]').forEach(el => el.classList.toggle('hidden', val !== 'volunteer'));
      container.querySelectorAll('[data-section="general-city"]').forEach(el => el.classList.toggle('hidden', val !== 'donor' && val !== 'volunteer'));
      container.querySelectorAll('[data-section="account-heading"]').forEach(el => el.classList.toggle('hidden', val !== 'centre' && val !== 'shelter'));

      if (val === 'centre') {
        nameLabel.innerHTML = 'Manager Full Name <span class="required">*</span>';
        nameInput.placeholder = 'Enter manager full name';
        headingText.textContent = 'Manager Account Information';
      } else if (val === 'shelter') {
        nameLabel.innerHTML = 'Coordinator Full Name <span class="required">*</span>';
        nameInput.placeholder = 'Enter coordinator full name';
        headingText.textContent = 'Shelter Coordinator Account';
      } else {
        nameLabel.innerHTML = 'Full Name <span class="required">*</span>';
        nameInput.placeholder = 'Enter full name';
      }
    }

    if (typeEl && typeEl.tagName === 'SELECT') {
      typeEl.addEventListener('change', updateVisibility);
    }
    updateVisibility();
  }

  function mount({ container, initialType = '', lockType = false }) {
    container.innerHTML = renderFormHtml({ initialType, lockType });
    bindDynamicFields(container);
  }

  
async function submit({ container, autoLogin = false, actorLabel = null }) {
  const getVal = (field) =>
    (container.querySelector(`[data-f="${field}"]`)?.value || "").trim();

  const errBox = container.querySelector('[data-f="errorBox"]');

  if (errBox) {
    errBox.style.color = "";
    errBox.textContent = "";
  }

  const setErr = (message) => {
    if (errBox) errBox.textContent = message;
    return { ok: false, error: message };
  };

  const accountType = getVal("accountType");
  const name = getVal("name");
  const email = getVal("email").toLowerCase();
  const phone = getVal("phone");

  const password =
    container.querySelector('[data-f="password"]')?.value || "";

  const confirmPassword =
    container.querySelector('[data-f="confirmPassword"]')?.value || "";

  if (!accountType || !ACCOUNT_TYPE_LABELS[accountType]) {
    return setErr("Please select an Account Type.");
  }

  if (!name || !email || !phone) {
    return setErr("Please complete your name, email and phone number.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return setErr("Please enter a valid email address.");
  }

  if (password.length < 6) {
    return setErr("Password must contain at least 6 characters.");
  }

  if (password !== confirmPassword) {
    return setErr("Password and Confirm Password do not match.");
  }

  const db = window.BlanketRunApp.loadDB();
  if (db.users.some((u) => String(u.email || "").trim().toLowerCase() === email)) {
    return setErr("An account with this email address already exists.");
  }

  const userId = generateUniqueId("USR", db.users);
  const newUser = {
    id: userId,
    name,
    email,
    password,
    phone,
    role: accountType,
    roleLabel: ACCOUNT_TYPE_LABELS[accountType],
    accountType: ACCOUNT_TYPE_LABELS[accountType],
    city: "",
    vehicle: "",
    status: "Active",
    createdAt: new Date().toISOString()
  };

  if (accountType === "centre") {
    const centreName = getVal("centreName");
    const address = getVal("centreAddress");
    const city = getVal("centreCity");
    const state = getVal("centreState");
    const pincode = getVal("centrePin");
    const contactPhone = getVal("centreContact");
    const capacity = Number(getVal("centreCapacity"));

    if (
      !centreName || !address || !city || !state ||
      !/^\d{6}$/.test(pincode) || !contactPhone ||
      !Number.isInteger(capacity) || capacity <= 0
    ) {
      return setErr("Please complete all Collection Centre information fields. Enter a valid six-digit PIN code and positive capacity.");
    }

    const centreId = generateUniqueId("CTR", db.centres);
    newUser.centreId = centreId;
    newUser.city = city;

    db.centres.push({
      id: centreId,
      name: centreName,
      address,
      city,
      state,
      pincode,
      contactPhone,
      capacity,
      availableStock: 0,
      managerId: userId,
      managerName: name,
      status: "Active"
    });
  }

  if (accountType === "shelter") {
    const shelterName = getVal("shelterName");
    const shelterType = getVal("shelterType");
    const address = getVal("shelterAddress");
    const city = getVal("shelterCity");
    const state = getVal("shelterState");
    const pincode = getVal("shelterPin");
    const contactPhone = getVal("shelterContact");
    const capacity = Number(getVal("shelterCapacity"));

    if (
      !shelterName || !shelterType || !address || !city ||
      !state || !/^\d{6}$/.test(pincode) || !contactPhone ||
      !Number.isInteger(capacity) || capacity <= 0
    ) {
      return setErr("Please complete all Shelter information fields. Enter a valid six-digit PIN code and positive capacity.");
    }

    const shelterId = generateUniqueId("SHL", db.shelters);
    newUser.shelterId = shelterId;
    newUser.city = city;

    db.shelters.push({
      id: shelterId,
      name: shelterName,
      type: shelterType,
      address,
      city,
      state,
      pincode,
      contactPhone,
      capacity,
      coordinatorId: userId,
      coordinatorName: name,
      status: "Active"
    });
  }

  if (
    accountType === "donor" ||
    accountType === "volunteer"
  ) {
    const city = getVal("city");
    if (!city) {
      return setErr("Please enter your city.");
    }
    newUser.city = city;
    if (accountType === "volunteer") {
      const vehicle = getVal("vehicle");
      if (vehicle) {
        newUser.vehicle = vehicle;
      }
    }
  }

  db.users.push(newUser);
  window.BlanketRunApp.saveDB(db);
  window.BlanketRunApp.logActivity(
    actorLabel || name,
    `Registered new ${ACCOUNT_TYPE_LABELS[accountType]} account (${email})`,
    "Auth"
  );

  if (autoLogin && window.BlanketRunAuth) {
    window.BlanketRunAuth.setSession(newUser);
    return {
      ok: true,
      user: newUser,
      redirect: window.BlanketRunAuth.ROLE_ROUTES[accountType]
    };
  }

  if (errBox) {
    errBox.style.color = "green";
    errBox.textContent = "Account created successfully! Please sign in.";
  }

  return {
    ok: true,
    user: newUser,
    redirect: "login.html?registered=1"
  };
}


  return {
    ACCOUNT_TYPE_LABELS,
    mount,
    submit
  };
})();
