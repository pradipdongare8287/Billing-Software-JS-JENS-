
const STORAGE_KEY = "jsJeansBillingData";

let savedProducts = [];
let billProducts = [];
let billHistory = [];
let savedBillSignature = "";

let currentBillNumber = "BILL-" + Date.now();
// =================================
// HTML ELEMENTS
// =================================

const masterProductForm = document.getElementById("masterProductForm");
const sizePriceContainer = document.getElementById("sizePriceContainer");
const addSizeBtn = document.getElementById("addSizeBtn");

const productSelect = document.getElementById("productSelect");
const sizeSelect = document.getElementById("sizeSelect");
const productRate = document.getElementById("productRate");
const productQty = document.getElementById("productQty");
const productForm = document.getElementById("productForm");

const billItems = document.getElementById("billItems");
const grandTotal = document.getElementById("grandTotal");

const exportBackupBtn = document.getElementById("exportBackupBtn");
const importBackupBtn = document.getElementById("importBackupBtn");
const backupFile = document.getElementById("backupFile");

const saveBillBtn = document.getElementById("saveBillBtn");
const paymentMode = document.getElementById("paymentMode");

const downloadExcelBtn = document.getElementById("downloadExcelBtn");


// =================================
// HTML ESCAPE
// =================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(char) {

        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        }[char];

    });

}


// =================================
// LOAD DATA
// =================================

function loadData() {

    try {

        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (data) {

            savedProducts = Array.isArray(data.products)
                ? data.products
                : [];

            billProducts = Array.isArray(data.billProducts)
                ? data.billProducts
                : [];

            billHistory = Array.isArray(data.billHistory)
                ? data.billHistory
                : [];

            savedBillSignature =
                typeof data.savedBillSignature === "string"
                    ? data.savedBillSignature
                    : "";

        }

    } catch (error) {

        console.error("Data loading error:", error);

    }

}


// =================================
// SAVE DATA
// =================================

function saveData() {

    localStorage.setItem(STORAGE_KEY, JSON.stringify({

        products: savedProducts,
        billProducts: billProducts,
        billHistory: billHistory,
        savedBillSignature: savedBillSignature

    }));

}


// =================================
// CREATE BILL SIGNATURE
// =================================

function createBillSignature() {

    return JSON.stringify({

        products: billProducts,
        paymentMode: paymentMode.value

    });

}


// =================================
// ADD SIZE ROW
// =================================

function addSizeRow(size = "", price = "") {

    const row = document.createElement("div");

    row.className = "size-price-row";

    row.innerHTML = `

        <input
            type="text"
            class="productSize"
            placeholder="Size (e.g. 30)"
            value="${escapeHTML(size)}"
            required
        >

        <input
            type="number"
            class="productPrice"
            placeholder="Price"
            min="1"
            step="0.01"
            value="${escapeHTML(price)}"
            required
        >

        <button
            type="button"
            class="btn btn-danger removeSizeBtn"
        >
            Remove
        </button>

    `;


    row.querySelector(".removeSizeBtn").addEventListener("click", function() {

        if (sizePriceContainer.querySelectorAll(".size-price-row").length > 1) {

            row.remove();

        } else {

            alert("At least one size is required!");

        }

    });


    sizePriceContainer.appendChild(row);

}


// =================================
// ADD SIZE BUTTON
// =================================

addSizeBtn.addEventListener("click", function() {

    addSizeRow();

});


// =================================
// SAVE PRODUCT + ADD EXISTING SIZE
// =================================

masterProductForm.addEventListener("submit", function(e) {

    e.preventDefault();

    const name = document.getElementById("masterProductName").value.trim();


    if (!name) {

        alert("Enter product name!");

        return;

    }


    const rows = sizePriceContainer.querySelectorAll(".size-price-row");

    const newSizes = [];

    const usedSizes = new Set();


    for (const row of rows) {

        const size = row.querySelector(".productSize").value.trim();

        const price = Number(row.querySelector(".productPrice").value);


        if (!size || !Number.isFinite(price) || price <= 0) {

            alert("Enter valid size and price!");

            return;

        }


        if (usedSizes.has(size.toLowerCase())) {

            alert("Duplicate size found in this form!");

            return;

        }


        usedSizes.add(size.toLowerCase());


        newSizes.push({

            size: size,
            price: price

        });

    }


    // FIND EXISTING PRODUCT

    const existingProduct = savedProducts.find(

        p => p.name.toLowerCase() === name.toLowerCase()

    );


    if (existingProduct) {

        // CHECK DUPLICATE SIZE

        for (const newSize of newSizes) {

            const alreadyExists = existingProduct.sizes.some(

                s => s.size.toLowerCase() === newSize.size.toLowerCase()

            );


            if (alreadyExists) {

                alert("Size " + newSize.size + " already exists!");

                return;

            }

        }


        // ADD NEW SIZES

        existingProduct.sizes.push(...newSizes);

        alert("New sizes added to existing product successfully!");

    } else {

        // CREATE NEW PRODUCT

        savedProducts.push({

            id: Date.now().toString() + Math.random().toString(36).slice(2),

            name: name,

            sizes: newSizes

        });

        alert("New product added successfully!");

    }


    saveData();

    displayProducts();

    masterProductForm.reset();

    sizePriceContainer.innerHTML = "";

    addSizeRow();

});


// =================================
// DISPLAY PRODUCTS
// =================================

function displayProducts() {

    // BILLING PRODUCT DROPDOWN

    productSelect.innerHTML = `
        <option value="">Select Product</option>
    `;

    savedProducts.forEach(product => {

        const option = document.createElement("option");

        option.value = product.id;

        option.textContent = product.name;

        productSelect.appendChild(option);

    });

}

// =================================
// PRODUCT SELECTION
// =================================

productSelect.addEventListener("change", function() {

    const product = savedProducts.find(

        p => p.id === this.value

    );


    sizeSelect.innerHTML = `

        <option value="">Select Size</option>

    `;

    productRate.value = "";


    if (!product) {

        sizeSelect.disabled = true;

        return;

    }


    product.sizes.forEach(item => {

        const option = document.createElement("option");

        option.value = item.size;

        option.textContent = item.size;

        sizeSelect.appendChild(option);

    });


    sizeSelect.disabled = false;

});


// =================================
// SIZE SELECTION
// =================================

sizeSelect.addEventListener("change", function() {

    const product = savedProducts.find(

        p => p.id === productSelect.value

    );


    if (!product) return;


    const selectedSize = product.sizes.find(

        s => s.size === this.value

    );


    productRate.value = selectedSize

        ? selectedSize.price

        : "";

});


// =================================
// ADD PRODUCT TO BILL
// =================================

productForm.addEventListener("submit", function(e) {

    e.preventDefault();


    const product = savedProducts.find(

        p => p.id === productSelect.value

    );


    const size = sizeSelect.value;

    const qty = Number(productQty.value);

    const rate = Number(productRate.value);


    if (

        !product ||
        !size ||
        !Number.isFinite(qty) ||
        qty <= 0 ||
        !Number.isFinite(rate) ||
        rate <= 0

    ) {

        alert("Please select product, size, rate and quantity!");

        return;

    }


    billProducts.push({

        name: product.name,

        size: size,

        rate: rate,

        qty: qty

    });


    // BILL MADHYE BADAL ZALA

    savedBillSignature = "";


    saveData();

    displayBill();

    productForm.reset();


    sizeSelect.innerHTML = `

        <option value="">Select Size</option>

    `;

    sizeSelect.disabled = true;

    productRate.value = "";

});


// =================================
// DISPLAY BILL
// =================================


function displayBill() {

    document.getElementById("invoiceNumber").textContent = currentBillNumber;

    billItems.innerHTML = "";

    

    let total = 0;


    if (billProducts.length === 0) {

        billItems.innerHTML = `

            <tr>

                <td colspan="6" class="empty">

                    No products added yet.

                </td>

            </tr>

        `;


        grandTotal.textContent = "₹0.00";
        calculateSplitPayment();
        return;

    }


    billProducts.forEach((item, index) => {

        const amount = Number(item.rate) * Number(item.qty);

        total += amount;


        const row = document.createElement("tr");


        row.innerHTML = `

            <td>${index + 1}</td>

            <td>
                ${escapeHTML(item.name)} - ${escapeHTML(item.size)}
            </td>

            <td>₹${Number(item.rate).toFixed(2)}</td>

            <td>${item.qty}</td>

            <td>₹${amount.toFixed(2)}</td>

            <td class="no-print">

                <button
                    type="button"
                    onclick="deleteProduct(${index})"
                >
                    Delete
                </button>

            </td>

        `;


        billItems.appendChild(row);

    });


    grandTotal.textContent = "₹" + total.toFixed(2);

}



 // =================================
 // SPLIT PAYMENT CALCULATION
 // =================================

const cashAmountInput = document.getElementById("cashAmount");
const remainingAmountDisplay = document.getElementById("remainingAmount");

function calculateSplitPayment() {

    const totalText = document.getElementById("grandTotal").textContent;

    const total = Number(totalText.replace(/[₹,\s]/g, "")) || 0;

    let cash = Number(cashAmountInput.value) || 0;

    if (cash < 0) cash = 0;

    const remaining = total - cash;

    remainingAmountDisplay.textContent =
        "₹" + Math.max(0, remaining).toFixed(2);
}

cashAmountInput.addEventListener("input", calculateSplitPayment);


// =================================
// DELETE BILL ITEM
// =================================

window.deleteProduct = function(index) {

    billProducts.splice(index, 1);

    savedBillSignature = "";

    saveData();

    displayBill();

};


// =================================
// CLEAR BILL
// =================================

document.getElementById("clearBtn").addEventListener("click", function() {

    if (!billProducts.length) return;


    if (confirm("Are you sure you want to clear the bill?")) {

        billProducts = [];

        savedBillSignature = "";

        saveData();

        displayBill();

    }

});


// =================================
// PRINT BILL
// =================================



document.getElementById("printBtn").addEventListener("click", function() {

    // CHECK PAYMENT MODE FIRST
    const selectedPaymentMode = document.getElementById("paymentMode").value;

    if (!selectedPaymentMode) {
        alert("Please select Payment Mode before printing bill!");
        return;
    }

    // AUTOMATICALLY SAVE BILL
    if (saveCurrentBill()) {

        // PRINT BILL
        window.print();

        // CLEAR OLD BILL AFTER PRINT
        billProducts = [];
        currentBillNumber = "BILL-" + Date.now();

        savedBillSignature = "";

        // RESET PAYMENT MODE
        document.getElementById("paymentMode").value = "";

        // SAVE AND REFRESH
        saveData();

        displayBill();
    }

});


// =================================
// 80MM ROLL PRINT SYSTEM
// =================================


document.getElementById("rollPrintBtn").addEventListener("click", function() {

    const selectedPaymentMode = document.getElementById("paymentMode").value;

    if (!selectedPaymentMode) {
        alert("Please select Payment Mode before printing bill!");
        return;
    }

    if (saveCurrentBill()) {

        const rollCSS = document.createElement("link");

        rollCSS.rel = "stylesheet";
        rollCSS.href = "/RollPrint.css";

        document.body.classList.add("roll-print-mode");

        rollCSS.onload = function() {

            window.addEventListener("afterprint", function() {

                document.body.classList.remove("roll-print-mode");
                rollCSS.remove();

                billProducts = [];
                currentBillNumber = "BILL-" + Date.now();
                savedBillSignature = "";

                document.getElementById("paymentMode").value = "";

                saveData();
                displayBill();

            }, { once: true });

            window.print();
        };

        document.head.appendChild(rollCSS);
    }

});




// =================================
// NEW BILL / RESET
// =================================

document.getElementById("resetBtn").addEventListener("click", function() {

    if (confirm("Start a new bill?")) {

        billProducts = [];

        savedBillSignature = "";

        saveData();

        displayBill();

        productForm.reset();


        sizeSelect.innerHTML = `

            <option value="">Select Size</option>

        `;

        sizeSelect.disabled = true;

        productRate.value = "";

    }

});




// =================================
// SAVE BILL TO HISTORY
// =================================



function saveCurrentBill() {

    // CHECK EMPTY BILL
    if (billProducts.length === 0) {
        alert("Please add products before saving bill!");
        return false;
    }

    // CREATE UNIQUE BILL SIGNATURE
    const currentSignature = createBillSignature();

    // CHECK DUPLICATE BILL
    if (currentSignature === savedBillSignature) {
        alert("This bill is already saved!");
        return false;
    }

    // CALCULATE TOTAL
    const total = billProducts.reduce((sum, item) => {
        return sum + (Number(item.rate) * Number(item.qty));
    }, 0);

    // GET PAYMENT DETAILS
    const cash = Number(cashAmountInput.value) || 0;
    const remaining = total - cash;
    const selectedPaymentMode = paymentMode.value;

    // VALIDATE CASH AMOUNT
    if (cash < 0 || cash > total) {
        alert("Please enter a valid Cash Amount!");
        return false;
    }

    // VALIDATE REMAINING PAYMENT MODE
    if (remaining > 0 && !selectedPaymentMode) {
        alert("Please select Remaining Payment Mode!");
        return false;
    }

    // CREATE BILL
    const bill = {
        billNumber: currentBillNumber,
        billDate: new Date().toISOString(),
        products: JSON.parse(JSON.stringify(billProducts)),
        total: total,

        cashAmount: cash,
        remainingAmount: remaining,
        paymentMode: remaining > 0 ? selectedPaymentMode : "NONE"
    };

    // SAVE BILL IN HISTORY
    billHistory.push(bill);

    // SHOW SAME BILL NUMBER ON PRINTED BILL
const invoiceNumberElement = document.getElementById("invoiceNumber");

if (invoiceNumberElement) {
    invoiceNumberElement.textContent = bill.billNumber;
}

    // SAVE SIGNATURE
    savedBillSignature = currentSignature;

    saveData();

    return true;
}


// MANUAL SAVE BUTTON
saveBillBtn.addEventListener("click", function() {

    if (saveCurrentBill()) {
        alert("Bill saved successfully!");
    }

});




// // =====================VALIDATION PAYMENT STAUS===========================


// document.getElementById("printBtn").addEventListener("click", function () {

//     const selectedPaymentMode = document.getElementById("paymentMode").value;

//     if (!selectedPaymentMode) {
//         alert("Please select Payment Mode before printing bill!");
//         return;
//     }

//     saveCurrentBill();
//     window.print();

// });


// =================================
// JSON BACKUP DOWNLOAD
// =================================



exportBackupBtn.addEventListener("click", function() {

    const backup = {

        app: "JS_JEANS_BILLING",

        version: 2,

        backupDate: new Date().toISOString(),

        products: savedProducts

    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "JS_Jeans_Backup.json";

    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

});




// =================================
// JSON BACKUP IMPORT
// =================================

importBackupBtn.addEventListener("click", function() {
    backupFile.click();
});

backupFile.addEventListener("change", function() {

    const file = this.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {

        try {

            const backup = JSON.parse(e.target.result);

            if (
                backup.app !== "JS_JEANS_BILLING" ||
                !Array.isArray(backup.products)
            ) {
                alert("Invalid backup file!");
                return;
            }

            if (!confirm("Restore products backup? Current bill will be cleared.")) {
                return;
            }

            // RESTORE PRODUCTS
            savedProducts = backup.products;

            // CLEAR CURRENT BILL
            billProducts = [];

            savedBillSignature = "";

            // SAVE UPDATED DATA
            saveData();

            // REFRESH DISPLAY
            displayProducts();
            displayBill();

            alert("मेन शाखेकडून बॅकअप यशस्वी मिळवला!");

        } catch (error) {

            alert("Unable to read backup file!");
            console.error(error);

        }

        backupFile.value = "";

    };

    reader.readAsText(file);

});




// =================================
// INITIAL LOAD
// =================================

loadData();

displayProducts();

displayBill();

sizeSelect.disabled = true;


if (sizePriceContainer.children.length === 0) {

    addSizeRow();

}


// =================================
// DOWNLOAD TODAY'S SALES IN EXCEL
// =================================


downloadExcelBtn.addEventListener("click", function() {

    // CHECK EXCEL LIBRARY
    if (typeof XLSX === "undefined") {
        alert("Excel library is not loaded!");
        return;
    }

    // GET TODAY'S DATE IN IST
    const now = new Date();

    const today = new Date(
        now.toLocaleString("en-US", {
            timeZone: "Asia/Kolkata"
        })
    );

    const todayKey = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    // FILTER TODAY'S BILLS
    const todayBills = billHistory.filter(bill => {

        const rawDate = String(bill.billDate);
        let billKey = "";

        if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
            billKey = rawDate.substring(0, 10);
        }
        else {
            const match = rawDate.match(
                /^(\d{1,2})\/(\d{1,2})\/(\d{4})/
            );

            if (match) {
                billKey =
                    match[3] + "-" +
                    match[2].padStart(2, "0") + "-" +
                    match[1].padStart(2, "0");
            }
        }

        return billKey === todayKey;
    });

    // CHECK TODAY'S BILLS
    if (todayBills.length === 0) {
        alert("Today's bills are not available!");
        return;
    }

    const excelData = [];

    let totalProductSale = 0;
    let totalCollectAmount = 0;
    let totalCashAmount = 0;
    let totalRemainingAmount = 0;

    // ADD BILL PRODUCTS TO EXCEL
    todayBills.forEach(bill => {

        
let cash = Number(bill.cashAmount) || 0;
let remaining = Number(bill.remainingAmount) || 0;

// CHECK BILL PAYMENT TOTAL
const billTotal = Number(bill.total) || 0;

// OLD BILL OR INCORRECT PAYMENT DATA
if (cash + remaining !== billTotal) {

    if (bill.paymentMode === "CASH") {
        cash = billTotal;
        remaining = 0;
    }
    else {
        cash = 0;
        remaining = billTotal;
    }
}

        const billTotalAmount = Number(bill.total) || 0;

        bill.products.forEach((product, productIndex) =>{

            const qty = Number(product.qty);
            const amount = Number(product.rate) * qty;

            totalProductSale += qty;

            excelData.push({

                "Bill No": bill.billNumber,

                "Bill Date": new Date(bill.billDate).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    hour12: true
                }),

                "Cash Amount": productIndex === 0 ? cash : "",

                "Remaining Amount": productIndex === 0 ? remaining : "",

                "Remaining Payment Mode": productIndex === 0 ? bill.paymentMode : "",

                "Product Name": product.name,

                "Size": product.size,

                "Qty": qty,

                "Total Amount": amount,

                "Bill Total": productIndex === 0 ? billTotalAmount : ""

            });

        });

        totalCollectAmount += Number(bill.total);
        totalCashAmount += cash;
        totalRemainingAmount += remaining;

    });

    // ADD FINAL TOTAL ROW
    excelData.push({

        "Bill No": "",

        "Bill Date": "",

        "Cash Amount": totalCashAmount,

        "Remaining Amount": totalRemainingAmount,

        "Remaining Payment Mode": "",

        "Product Name": "TOTAL PRODUCT SALE",

        "Size": "",

        "Qty": totalProductSale,

        "Total Amount": totalCollectAmount
        

        

    });

    // CREATE EXCEL WORKBOOK
    
// CREATE EXCEL WORKBOOK
const workbook = XLSX.utils.book_new();

const worksheet = XLSX.utils.json_to_sheet(excelData);

// GET EXCEL RANGE
const range = XLSX.utils.decode_range(worksheet["!ref"]);

// AUTOMATIC COLUMN WIDTH
const columnWidths = [];

for (let C = range.s.c; C <= range.e.c; C++) {

    let maxLength = 0;

    for (let R = range.s.r; R <= range.e.r; R++) {

        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });

        const cell = worksheet[cellAddress];

        if (cell && cell.v !== undefined) {
            maxLength = Math.max(maxLength, String(cell.v).length);
        }
    }

    columnWidths.push({
        wch: Math.min(Math.max(maxLength + 4, 12), 35)
    });
}

worksheet["!cols"] = columnWidths;

// APPLY CELL BORDERS AND ALIGNMENT
for (let R = range.s.r; R <= range.e.r; R++) {

    for (let C = range.s.c; C <= range.e.c; C++) {

        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });

        const cell = worksheet[cellAddress];

        if (!cell) continue;

        cell.s = {
            border: {
                top: { style: "thin", color: { rgb: "B7C9D6" } },
                bottom: { style: "thin", color: { rgb: "B7C9D6" } },
                left: { style: "thin", color: { rgb: "B7C9D6" } },
                right: { style: "thin", color: { rgb: "B7C9D6" } }
            },
            alignment: {
                vertical: "center",
                horizontal: C === 0 || C === 1 || C === 4 || C === 5
                    ? "center"
                    : "left"
            }
        };

        // HEADER ROW DESIGN
        if (R === 0) {
            cell.s.fill = {
                patternType: "solid",
                fgColor: { rgb: "17365D" }
            };

            cell.s.font = {
                bold: true,
                color: { rgb: "FFFFFF" },
                sz: 11
            };

            cell.s.alignment = {
                horizontal: "center",
                vertical: "center"
            };
        }

        // TOTAL PRODUCT SALE ROW DESIGN
        if (R === range.e.r) {
            cell.s.fill = {
                patternType: "solid",
                fgColor: { rgb: "D9EAD3" }
            };

            cell.s.font = {
                bold: true,
                color: { rgb: "274E13" },
                sz: 11
            };
        }
    }
}

// HEADER AND TOTAL ROW HEIGHT
worksheet["!rows"] = [
    { hpt: 25 },
    ...Array.from(
        { length: Math.max(0, range.e.r - 1) },
        () => ({ hpt: 22 })
    ),
    { hpt: 25 }
];

// AMOUNT FORMAT
for (let R = 1; R <= range.e.r; R++) {

    ["C", "D", "I"].forEach(col => {

        const cell = worksheet[col + (R + 1)];

        if (cell && typeof cell.v === "number") {
            cell.z = '₹#,##0.00';
        }
    });
}


    // ADD SHEET
    XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Today's Sales"
    );

    // EXCEL FILE NAME
    const fileName =
        "JS_JEANS_TODAY_SALES_" +
        todayKey +
        ".xlsx";

    // DOWNLOAD EXCEL
    XLSX.writeFile(workbook, fileName);

});


// =================================
// DISPLAY TODAY'S DATE ON INVOICE
// =================================

const billDateElement = document.getElementById("billDate");

if (billDateElement) {

    billDateElement.textContent = new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });

}



// ADMIN CODE SYSTEM

const adminCodeInput = document.getElementById("adminCodeInput");
const adminCodeBtn = document.getElementById("adminCodeBtn");
const adminCodeError = document.getElementById("adminCodeError");

const adminCodeSection = document.getElementById("adminCodeSection");
const productManagementSection = document.getElementById("productManagementSection");
const adminLogoutBtn = document.getElementById("adminLogoutBtn");

adminCodeBtn.addEventListener("click", function () {

    const now = new Date();

    const todayDate = String(now.getDate()).padStart(2, "0");
    const currentMinute = String(now.getMinutes()).padStart(2, "0");

    const correctCode = "JS" + todayDate + currentMinute;

    if (adminCodeInput.value === correctCode) {

        adminCodeSection.style.display = "none";
        productManagementSection.style.display = "block";

        adminCodeError.textContent = "";
        adminCodeInput.value = "";

    } else {

        adminCodeError.textContent = "Wrong Admin Code!";
    }

});

adminLogoutBtn.addEventListener("click", function () {

    productManagementSection.style.display = "none";
    adminCodeSection.style.display = "block";

    adminCodeInput.value = "";
    adminCodeError.textContent = "";

});
