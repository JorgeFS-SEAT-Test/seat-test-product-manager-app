const state = {
    products: [],
    query: ""
};

const dom = {
    cardRack: document.getElementById("cardsWrap"),
    totalLabel: document.getElementById("itemsCount"),
    flashMessage: document.getElementById("flashMsg"),
    formFeedback: document.getElementById("formFeedback"),
    addForm: document.getElementById("newItemForm"),
    searchBox: document.getElementById("searchBox"),
    quickAddBtn: document.getElementById("quickAddBtn"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    cardTemplate: document.getElementById("itemCardTpl")
};

dom.submitBtn = dom.addForm?.querySelector("button[type='submit']");

const RANDOM_NAME_POOL = ["Mouse", "Headphones", "Notebook", "Desk Lamp", "Water Bottle", "Keyboard"];
const RANDOM_CATEGORY_POOL = ["Office", "Electronics", "Fitness", "Home", "Accessories", "Kitchen"];
const FORM_FIELD_IDS = ["nameField", "priceField", "categoryField"];

const euroFormatter = new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR"
});

function assertRequiredDom() {
    const requiredElements = [
        "cardRack",
        "totalLabel",
        "flashMessage",
        "formFeedback",
        "addForm",
        "searchBox",
        "quickAddBtn",
        "clearSearchBtn",
        "cardTemplate",
        "submitBtn"
    ];

    requiredElements.forEach(key => {
        if (!dom[key]) {
            throw new Error(`Missing required element: ${key}`);
        }
    });
}

function setCatalogMessage(message, tone = "") {
    dom.flashMessage.textContent = message;
    dom.flashMessage.className = "catalog__status";
    if (tone) {
        dom.flashMessage.classList.add(`catalog__status--${tone}`);
    }
}

function setFormMessage(message, tone = "") {
    dom.formFeedback.textContent = message;
    dom.formFeedback.className = "product-form__feedback";
    if (tone) {
        dom.formFeedback.classList.add(`product-form__feedback--${tone}`);
    }
}

function setBusyState(isBusy) {
    dom.cardRack.setAttribute("aria-busy", isBusy ? "true" : "false");
    dom.quickAddBtn.disabled = isBusy;
    dom.submitBtn.disabled = isBusy;
}

function formatMoney(amount) {
    return euroFormatter.format(amount);
}

function normalizeSearchText(value) {
    return String(value || "").trim().toLowerCase();
}

function getVisibleProducts() {
    const searchTerm = normalizeSearchText(state.query);

    if (!searchTerm) {
        return [...state.products];
    }

    return state.products.filter(product => {
        const name = normalizeSearchText(product.name);
        const category = normalizeSearchText(product.category);
        return name.includes(searchTerm) || category.includes(searchTerm);
    });
}

function renderLoadingCards() {
    dom.cardRack.innerHTML = "";

    for (let i = 0; i < 3; i += 1) {
        const item = document.createElement("li");
        item.className = "catalog__item catalog__item--ghost";
        item.setAttribute("aria-hidden", "true");
        item.innerHTML = '<div class="item-card item-card--ghost"><span class="item-card__ghost-line"></span><span class="item-card__ghost-line"></span><span class="item-card__ghost-pill"></span></div>';
        dom.cardRack.append(item);
    }
}

function createProductCard(product) {
    const cardNode = dom.cardTemplate.content.firstElementChild.cloneNode(true);
    const nameNode = cardNode.querySelector(".item-card__name");
    const categoryNode = cardNode.querySelector(".item-card__category");
    const priceNode = cardNode.querySelector(".item-card__price");
    const cardNodeArticle = cardNode.querySelector(".item-card");

    nameNode.textContent = product.name;
    categoryNode.textContent = product.category;
    priceNode.textContent = formatMoney(product.price);

    const headingId = `item-name-${product.id}`;
    nameNode.id = headingId;
    cardNodeArticle.setAttribute("aria-labelledby", headingId);

    const deleteButton = cardNode.querySelector("button");
    deleteButton.dataset.id = String(product.id);
    deleteButton.setAttribute("aria-label", `Delete ${product.name} from product list`);

    return cardNode;
}

function renderProducts() {
    const visibleProducts = getVisibleProducts();
    const searchTerm = normalizeSearchText(state.query);

    dom.totalLabel.textContent = `${visibleProducts.length} item${visibleProducts.length === 1 ? "" : "s"}`;
    dom.cardRack.innerHTML = "";

    if (visibleProducts.length === 0) {
        const emptyState = document.createElement("li");
        emptyState.className = "catalog__empty";
        emptyState.textContent = searchTerm
            ? "No products match this filter."
            : "Your catalog is empty. Add a product to get started.";
        dom.cardRack.append(emptyState);
        return;
    }

    visibleProducts.forEach(product => {
        dom.cardRack.append(createProductCard(product));
    });
}

function clearFieldState(input) {
    input.removeAttribute("aria-invalid");
    input.closest(".product-form__field")?.classList.remove("product-form__field--invalid");
}

function markFieldInvalid(fieldId) {
    const field = document.getElementById(fieldId);
    if (!field) {
        return;
    }

    field.setAttribute("aria-invalid", "true");
    field.closest(".product-form__field")?.classList.add("product-form__field--invalid");
}

function resetFieldState() {
    FORM_FIELD_IDS.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            clearFieldState(field);
        }
    });
}

function validateDraft(draft) {
    const issues = [];

    if (!draft.name || draft.name.length < 2) {
        issues.push({ fieldId: "nameField", message: "Name must have at least 2 characters." });
    }

    if (!Number.isFinite(draft.price) || draft.price <= 0) {
        issues.push({ fieldId: "priceField", message: "Price must be greater than 0." });
    }

    if (!draft.category || draft.category.length < 2) {
        issues.push({ fieldId: "categoryField", message: "Category must have at least 2 characters." });
    }

    return issues;
}

async function readApiErrorMessage(response, fallbackMessage) {
    try {
        const responseBody = await response.json();
        return responseBody.message || fallbackMessage;
    } catch (error) {
        return fallbackMessage;
    }
}

const productApi = {
    async list() {
        const response = await fetch("/api/products", {
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Could not load products"));
        }

        return response.json();
    },

    async create(draft) {
        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(draft)
        });

        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Could not create product"));
        }

        return response.json();
    },

    async remove(productId) {
        const response = await fetch(`/api/products/${productId}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error(await readApiErrorMessage(response, "Could not delete product"));
        }
    }
};

function syncQueryToUrl() {
    const url = new URL(window.location.href);
    const trimmedQuery = state.query.trim();

    if (trimmedQuery) {
        url.searchParams.set("q", trimmedQuery);
    } else {
        url.searchParams.delete("q");
    }

    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

function hydrateQueryFromUrl() {
    const queryFromUrl = new URL(window.location.href).searchParams.get("q");
    if (!queryFromUrl) {
        return;
    }

    state.query = queryFromUrl;
    dom.searchBox.value = queryFromUrl;
}

async function loadProducts() {
    setBusyState(true);
    setCatalogMessage("Loading products...", "info");
    renderLoadingCards();

    try {
        state.products = await productApi.list();
        renderProducts();
        setCatalogMessage("Catalog ready.", "info");
    } catch (error) {
        setCatalogMessage(error.message, "error");
        dom.cardRack.innerHTML = "";
    } finally {
        setBusyState(false);
    }
}

async function createProduct(draft) {
    setBusyState(true);

    try {
        const savedProduct = await productApi.create(draft);
        state.products = [...state.products, savedProduct].sort((left, right) => left.id - right.id);
        renderProducts();
    } finally {
        setBusyState(false);
    }
}

async function deleteProduct(productId, deleteButton) {
    deleteButton.disabled = true;

    try {
        await productApi.remove(productId);
        state.products = state.products.filter(product => product.id !== productId);
        renderProducts();
    } finally {
        deleteButton.disabled = false;
    }
}

function buildDraftFromForm(formElement) {
    const formData = new FormData(formElement);

    return {
        name: String(formData.get("name") || "").trim(),
        price: Number(formData.get("price")),
        category: String(formData.get("category") || "").trim()
    };
}

function buildRandomDraft() {
    const randomName = RANDOM_NAME_POOL[Math.floor(Math.random() * RANDOM_NAME_POOL.length)];
    const randomCategory = RANDOM_CATEGORY_POOL[Math.floor(Math.random() * RANDOM_CATEGORY_POOL.length)];
    const randomPrice = (Math.random() * 250 + 15).toFixed(2);

    return {
        name: `${randomName} ${Math.floor(Math.random() * 900 + 100)}`,
        category: randomCategory,
        price: Number(randomPrice)
    };
}

async function handleAddProduct(event) {
    event.preventDefault();

    const draft = buildDraftFromForm(dom.addForm);
    resetFieldState();
    setFormMessage("");

    const issues = validateDraft(draft);
    if (issues.length > 0) {
        issues.forEach(issue => markFieldInvalid(issue.fieldId));
        setFormMessage(issues[0].message, "error");
        setCatalogMessage("Please fix the highlighted fields.", "error");

        const firstInvalidField = document.getElementById(issues[0].fieldId);
        firstInvalidField?.focus();
        return;
    }

    try {
        await createProduct(draft);
        dom.addForm.reset();
        setFormMessage("Product created successfully.", "ok");
        setCatalogMessage("Product added.", "ok");
    } catch (error) {
        setFormMessage(error.message, "error");
        setCatalogMessage(error.message, "error");
    }
}

function handleFormInput(event) {
    if (event.target instanceof HTMLInputElement) {
        clearFieldState(event.target);
    }
}

function handleSearchInput(event) {
    state.query = String(event.target.value || "");
    syncQueryToUrl();
    renderProducts();

    if (state.query.trim()) {
        setCatalogMessage("Filter applied.", "info");
        return;
    }

    setCatalogMessage("Showing all products.", "info");
}

function handleClearSearch() {
    state.query = "";
    dom.searchBox.value = "";
    syncQueryToUrl();
    renderProducts();
    setCatalogMessage("Filter cleared.", "info");
    dom.searchBox.focus();
}

async function handleDelete(event) {
    if (!(event.target instanceof Element)) {
        return;
    }

    const deleteButton = event.target.closest("button[data-id]");
    if (!deleteButton) {
        return;
    }

    const productId = Number(deleteButton.dataset.id);
    if (!Number.isFinite(productId)) {
        return;
    }

    try {
        await deleteProduct(productId, deleteButton);
        setCatalogMessage("Product removed.", "ok");
    } catch (error) {
        setCatalogMessage(error.message, "error");
    }
}

async function handleQuickAdd() {
    try {
        await createProduct(buildRandomDraft());
        setCatalogMessage("Random product added.", "ok");
    } catch (error) {
        setCatalogMessage(error.message, "error");
    }
}

function registerEvents() {
    dom.addForm.addEventListener("submit", handleAddProduct);
    dom.addForm.addEventListener("input", handleFormInput);
    dom.searchBox.addEventListener("input", handleSearchInput);
    dom.clearSearchBtn.addEventListener("click", handleClearSearch);
    dom.cardRack.addEventListener("click", handleDelete);
    dom.quickAddBtn.addEventListener("click", handleQuickAdd);
}

function initializeApplication() {
    assertRequiredDom();
    hydrateQueryFromUrl();
    registerEvents();
    loadProducts();
}

initializeApplication();
