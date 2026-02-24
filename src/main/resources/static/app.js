const uiBag = {
    catalog: [],
    query: ""
};

const cardRack = document.getElementById("cardsWrap");
const totalLabel = document.getElementById("itemsCount");
const flashMsg = document.getElementById("flashMsg");
const formFeedback = document.getElementById("formFeedback");
const addForm = document.getElementById("newItemForm");
const searchBox = document.getElementById("searchBox");
const quickAddBtn = document.getElementById("quickAddBtn");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const cardTpl = document.getElementById("itemCardTpl");
const submitBtn = addForm.querySelector("button[type='submit']");

const namePool = ["Mouse", "Headphones", "Notebook", "Desk Lamp", "Water Bottle", "Keyboard"];
const categoryPool = ["Office", "Electronics", "Fitness", "Home", "Accessories", "Kitchen"];

function showNotice(text, tone = "") {
    flashMsg.textContent = text;
    flashMsg.className = "catalog__status";
    if (tone) {
        flashMsg.classList.add(`catalog__status--${tone}`);
    }
}

function showFormMessage(text, tone = "") {
    formFeedback.textContent = text;
    formFeedback.className = "product-form__feedback";
    if (tone) {
        formFeedback.classList.add(`product-form__feedback--${tone}`);
    }
}

function setBusyState(isBusy) {
    cardRack.setAttribute("aria-busy", isBusy ? "true" : "false");
    quickAddBtn.disabled = isBusy;
    submitBtn.disabled = isBusy;
}

function asMoney(amount) {
    return new Intl.NumberFormat("en-IE", {
        style: "currency",
        currency: "EUR"
    }).format(amount);
}

function paintLoadingCards() {
    cardRack.innerHTML = "";
    for (let i = 0; i < 3; i += 1) {
        const item = document.createElement("li");
        item.className = "catalog__item catalog__item--ghost";
        item.setAttribute("aria-hidden", "true");
        item.innerHTML = '<div class="item-card item-card--ghost"><span class="item-card__ghost-line"></span><span class="item-card__ghost-line"></span><span class="item-card__ghost-pill"></span></div>';
        cardRack.append(item);
    }
}

function makeCard(item) {
    const cardNode = cardTpl.content.firstElementChild.cloneNode(true);
    const cardName = cardNode.querySelector(".item-card__name");
    const cardCategory = cardNode.querySelector(".item-card__category");
    const cardPrice = cardNode.querySelector(".item-card__price");
    const cardArticle = cardNode.querySelector(".item-card");

    cardName.textContent = item.name;
    cardCategory.textContent = item.category;
    cardPrice.textContent = asMoney(item.price);

    const headingId = `item-name-${item.id}`;
    cardName.id = headingId;
    cardArticle.setAttribute("aria-labelledby", headingId);

    const removeBtn = cardNode.querySelector("button");
    removeBtn.setAttribute("aria-label", `Delete ${item.name} from product list`);
    removeBtn.dataset.id = String(item.id);

    return cardNode;
}

function paintCards() {
    const needle = uiBag.query.trim().toLowerCase();
    const visibleItems = needle
        ? uiBag.catalog.filter(item =>
            item.name.toLowerCase().includes(needle) ||
            item.category.toLowerCase().includes(needle)
        )
        : [...uiBag.catalog];

    totalLabel.textContent = `${visibleItems.length} item${visibleItems.length === 1 ? "" : "s"}`;
    cardRack.innerHTML = "";

    if (visibleItems.length === 0) {
        const emptyMsg = document.createElement("li");
        emptyMsg.className = "catalog__empty";
        emptyMsg.textContent = needle
            ? "No products match this filter."
            : "Your catalog is empty. Add a product to get started.";
        cardRack.append(emptyMsg);
        return;
    }

    visibleItems.forEach(item => {
        cardRack.append(makeCard(item));
    });
}

function clearFieldState(input) {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    input.closest(".product-form__field")?.classList.remove("product-form__field--invalid");
}

function markFieldInvalid(inputId) {
    const field = document.getElementById(inputId);
    if (!field) {
        return;
    }
    field.setAttribute("aria-invalid", "true");
    field.closest(".product-form__field")?.classList.add("product-form__field--invalid");
}

function resetFieldStates() {
    ["nameField", "priceField", "categoryField"].forEach(id => {
        const field = document.getElementById(id);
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

async function pickApiMessage(response, fallbackText) {
    try {
        const body = await response.json();
        return body.message || fallbackText;
    } catch (err) {
        return fallbackText;
    }
}

async function loadItems() {
    setBusyState(true);
    showNotice("Loading products...", "info");
    paintLoadingCards();

    try {
        const res = await fetch("/api/products");
        if (!res.ok) {
            throw new Error(await pickApiMessage(res, "Could not load products"));
        }

        uiBag.catalog = await res.json();
        paintCards();
        showNotice("Catalog ready.", "info");
    } catch (err) {
        showNotice(err.message, "error");
        cardRack.innerHTML = "";
    } finally {
        setBusyState(false);
    }
}

async function postItem(draft) {
    setBusyState(true);

    try {
        const res = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(draft)
        });

        if (!res.ok) {
            throw new Error(await pickApiMessage(res, "Could not create product"));
        }

        const savedItem = await res.json();
        uiBag.catalog.push(savedItem);
        uiBag.catalog.sort((left, right) => left.id - right.id);
        paintCards();
    } finally {
        setBusyState(false);
    }
}

async function trashItem(itemId, removeBtn) {
    removeBtn.disabled = true;

    try {
        const res = await fetch(`/api/products/${itemId}`, {
            method: "DELETE"
        });

        if (!res.ok) {
            throw new Error(await pickApiMessage(res, "Could not delete product"));
        }

        uiBag.catalog = uiBag.catalog.filter(item => item.id !== itemId);
        paintCards();
    } finally {
        removeBtn.disabled = false;
    }
}

addForm.addEventListener("submit", async event => {
    event.preventDefault();

    const formData = new FormData(addForm);
    const draft = {
        name: String(formData.get("name") || "").trim(),
        price: Number(formData.get("price")),
        category: String(formData.get("category") || "").trim()
    };

    resetFieldStates();
    showFormMessage("");

    const issues = validateDraft(draft);
    if (issues.length > 0) {
        issues.forEach(issue => markFieldInvalid(issue.fieldId));
        showFormMessage(issues[0].message, "error");
        showNotice("Please fix the highlighted fields.", "error");

        const firstField = document.getElementById(issues[0].fieldId);
        firstField?.focus();
        return;
    }

    try {
        await postItem(draft);
        addForm.reset();
        showFormMessage("Product created successfully.", "ok");
        showNotice("Product added.", "ok");
    } catch (err) {
        showFormMessage(err.message, "error");
        showNotice(err.message, "error");
    }
});

addForm.addEventListener("input", event => {
    if (event.target instanceof HTMLInputElement) {
        clearFieldState(event.target);
    }
});

searchBox.addEventListener("input", event => {
    uiBag.query = event.target.value;
    paintCards();
    if (uiBag.query.trim()) {
        showNotice("Filter applied.", "info");
    } else {
        showNotice("Showing all products.", "info");
    }
});

clearSearchBtn.addEventListener("click", () => {
    uiBag.query = "";
    searchBox.value = "";
    paintCards();
    showNotice("Filter cleared.", "info");
    searchBox.focus();
});

cardRack.addEventListener("click", async event => {
    const removeBtn = event.target.closest("button[data-id]");
    if (!removeBtn) {
        return;
    }

    const itemId = Number(removeBtn.dataset.id);
    if (!Number.isFinite(itemId)) {
        return;
    }

    try {
        await trashItem(itemId, removeBtn);
        showNotice("Product removed.", "ok");
    } catch (err) {
        showNotice(err.message, "error");
    }
});

quickAddBtn.addEventListener("click", async () => {
    const pickName = namePool[Math.floor(Math.random() * namePool.length)];
    const pickCategory = categoryPool[Math.floor(Math.random() * categoryPool.length)];
    const pickPrice = (Math.random() * 250 + 15).toFixed(2);

    const draft = {
        name: `${pickName} ${Math.floor(Math.random() * 900 + 100)}`,
        category: pickCategory,
        price: Number(pickPrice)
    };

    try {
        await postItem(draft);
        showNotice("Random product added.", "ok");
    } catch (err) {
        showNotice(err.message, "error");
    }
});

loadItems();
