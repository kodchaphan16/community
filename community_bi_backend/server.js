const path = require("path");
const env = process.env.NODE_ENV || "development";
require("dotenv").config({ path: path.join(__dirname, `.env.${env}`) });
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const bcrypt = require("bcrypt");

const app = express();
app.use(cors());
app.use(express.json());

console.log("==== Node Environment ====");
console.log(`NODE_ENV: ${process.env.NODE_ENV || "development"}`);
console.log("========================");

const uploadDirDev = path.join(__dirname, "uploads");
const uploadDirProd = path.join(__dirname, "..", "uploads");
const uploadDir =
  process.env.NODE_ENV === "production" ? uploadDirProd : uploadDirDev;

// สร้างโฟลเดอร์ uploads ถ้ายังไม่มี
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use("/uploads", express.static(uploadDir));

// --- Database Connection (Pool) ---
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "bi_dashboard",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 30,
  queueLimit: 0,
});

console.log("==== Database Config ====");
console.log(`DB_HOST: ${process.env.DB_HOST || "localhost"}`);
console.log(`DB_PORT: ${Number(process.env.DB_PORT) || 3306}`);
console.log(`DB_USER: ${process.env.DB_USER || "root"}`);
console.log(`DB_NAME: ${process.env.DB_NAME || "bi_dashboard"}`);
console.log(`APP_PORT: ${process.env.PORT || 3001}`);
console.log(
  `DB_CONNECTION_LIMIT: ${Number(process.env.DB_CONNECTION_LIMIT) || 30}`
);
console.log("========================");

const db = pool.promise();

// Simple API endpoint to test server status and database connection
app.get("/api/test", async (req, res) => {
  try {
    await db.query("SELECT 1");
    return res.status(200).json({ message: "Server is running" });
  } catch (error) {
    res
      .status(500)
      .json({ status: "error", message: "DB connection failed", error });
  }
});

// Temporary function to reset password for user "admin"
app.get("/api/reset-admin-password", async (req, res) => {
  const username = "admin";
  const newPassword = "admin";

  try {
    const [users] = await db.query("SELECT * FROM users WHERE username = ?", [
      username,
    ]);
    if (users.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.query("UPDATE users SET password = ? WHERE username = ?", [
      hashedPassword,
      username,
    ]);
    res.json({ message: "Password reset successful" });
  } catch (error) {
    res.status(500).json({ message: "Reset failed", error });
  }
});

// เช็ค Connection
pool.getConnection((err, connection) => {
  if (err) {
    console.error("❌ DB Error:", err.message);
  } else {
    console.log(
      `✅ Connected to Database: ${process.env.DB_NAME || "bi_dashboard"}`
    );
    connection.release();
  }
});

// --- Upload Config ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage: storage });

// ==========================================
// 🚀 SERVE REACT BUILD (Production)
// ==========================================
const distPath = path.join(__dirname, "dist");
const buildPath = path.join(__dirname, "build");
let finalFrontendPath = "";

if (fs.existsSync(distPath)) {
  finalFrontendPath = distPath;
} else if (fs.existsSync(buildPath)) {
  finalFrontendPath = buildPath;
}

if (finalFrontendPath) {
  app.use(express.static(finalFrontendPath));
}

// ==========================================
// 🔐 Auth APIs (Login / Register)
// ==========================================

app.post("/api/register", async (req, res) => {
  const { org_name, username, password, role } = req.body;
  if (!org_name || !username || !password)
    return res.status(400).json({ message: "ข้อมูลไม่ครบ" });

  pool.getConnection(async (err, conn) => {
    if (err) return res.status(500).json({ message: "DB Error" });

    try {
      const [existingUsers] = await conn
        .promise()
        .query("SELECT id FROM users WHERE username = ?", [username]);
      if (existingUsers.length > 0) {
        conn.release();
        return res.status(400).json({ message: "ชื่อผู้ใช้นี้ถูกใช้งานแล้ว" });
      }

      await conn.promise().beginTransaction();

      const [orgResult] = await conn
        .promise()
        .query("INSERT INTO organizations (name) VALUES (?)", [org_name]);
      const newOrgId = orgResult.insertId;
      const hashedPassword = await bcrypt.hash(password, 10);

      await conn
        .promise()
        .query(
          "INSERT INTO users (organization_id, username, password, role, created_at) VALUES (?, ?, ?, ?, NOW())",
          [newOrgId, username, hashedPassword, role || "Admin"]
        );

      await conn.promise().commit();
      conn.release();
      res.status(201).json({ message: "Registration successful" });
    } catch (error) {
      await conn.promise().rollback();
      conn.release();
      res.status(500).json({ message: "Register Failed", error });
    }
  });
});

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  const sql = `SELECT u.*, o.name as org_name FROM users u JOIN organizations o ON u.organization_id = o.id WHERE u.username = ?`;
  pool.query(sql, [username], async (err, results) => {
    if (err || results.length === 0)
      return res.status(401).json({ message: "User not found" });
    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: "Password Incorrect" });
    res.json({
      id: user.id,
      username: user.username,
      role: user.role,
      organization_id: user.organization_id,
      org_name: user.org_name,
    });
  });
});

// ==========================================
// 🏷️ Metadata APIs (Category / Variants)
// ==========================================

app.get("/api/categories", (req, res) => {
  const { org_id } = req.query;
  const sql =
    "SELECT * FROM product_categories WHERE organization_id = ? ORDER BY name ASC";
  pool.query(sql, [org_id], (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

app.post("/api/categories", (req, res) => {
  const { org_id, name } = req.body;
  pool.query(
    "SELECT id FROM product_categories WHERE organization_id = ? AND name = ?",
    [org_id, name],
    (err, results) => {
      if (results && results.length > 0) return res.json({ id: results[0].id });
      pool.query(
        "INSERT INTO product_categories (organization_id, name) VALUES (?, ?)",
        [org_id, name],
        (err, result) => {
          if (err) return res.status(500).send(err);
          res.json({ id: result.insertId, name });
        }
      );
    }
  );
});

app.get("/api/variant-options", (req, res) => {
  const { org_id } = req.query;
  pool.query(
    "SELECT * FROM variant_options WHERE organization_id = ? ORDER BY name ASC",
    [org_id],
    (err, results) => {
      res.json(results || []);
    }
  );
});

app.post("/api/variant-options", (req, res) => {
  const { org_id, name } = req.body;
  pool.query(
    "INSERT INTO variant_options (organization_id, name) VALUES (?, ?)",
    [org_id, name],
    (err, result) => {
      if (err) return res.status(500).send(err);
      res.json({ id: result.insertId, name });
    }
  );
});

// ==========================================
// 📦 Product Management APIs (Production)
// ==========================================

app.get("/api/products", (req, res) => {
  const { org_id } = req.query;
  const sql = `
    SELECT p.*, c.name AS category_name 
    FROM products p 
    LEFT JOIN product_categories c ON p.category_id = c.id 
    WHERE p.organization_id = ? 
    ORDER BY p.id DESC
  `;

  pool.query(sql, [org_id], (err, products) => {
    if (err) return res.status(500).json(err);
    if (!products || products.length === 0) return res.json([]);

    const productIds = products.map((p) => p.id);
    const sqlVariants = `SELECT * FROM product_variants WHERE product_id IN (?)`;

    pool.query(sqlVariants, [productIds], (err, variants) => {
      const variantsList = err ? [] : variants;
      const finalData = products.map((p) => ({
        ...p,
        category: p.category_name || "ไม่ระบุ",
        image_url: p.image_url ? `/uploads/${p.image_url}` : null,
        cost_breakdown: p.cost_breakdown ? JSON.parse(p.cost_breakdown) : {},
        variants: variantsList.filter((v) => v.product_id === p.id),
      }));
      res.json(finalData);
    });
  });
});

// 📌 ฟังก์ชันช่วยแปลงวันที่ให้ MySQL อ่านได้ชัวร์ๆ
const getMySQLDate = (dateStr) => {
  if (dateStr && dateStr.includes(":")) return dateStr;
  const now = new Date();
  const tzOffset = now.getTimezoneOffset() * 60000;
  return new Date(now - tzOffset).toISOString().slice(0, 19).replace("T", " ");
};

// ✅ API เพิ่มสินค้า/บันทึกการผลิต
app.post("/api/products", upload.single("image"), async (req, res) => {
  let {
    name,
    category_id,
    price,
    cost,
    stock,
    unit,
    cost_breakdown,
    org_id,
    variants,
    transaction_date,
  } = req.body;

  org_id = parseInt(org_id) || 0;
  category_id =
    category_id && category_id !== "null" ? parseInt(category_id) : null;
  price = parseFloat(price) || 0;
  cost = parseFloat(cost) || 0;
  stock = parseInt(stock) || 0;
  const variantsList = variants ? JSON.parse(variants) : [];

  let finalImage = req.file ? req.file.filename : req.body.image_url || null;
  if (finalImage && finalImage.includes("/uploads/")) {
    finalImage = finalImage.split("/uploads/")[1];
  }

  const finalDate = getMySQLDate(transaction_date);

  if (!org_id) return res.status(400).json({ message: "Org ID required" });

  try {
    if (variantsList.length > 0) {
      let totalAddedStock = 0;
      let targetProductId = null;

      for (const v of variantsList) {
        const [existing] = await db.query(
          `SELECT p.id as p_id, v.id as v_id 
           FROM products p 
           JOIN product_variants v ON p.id = v.product_id 
           WHERE p.name = ? AND (p.category_id = ? OR p.category_id IS NULL) AND v.name = ? AND p.organization_id = ?`,
          [name, category_id, v.name, org_id]
        );

        const addedQty = parseInt(v.stock) || 0;
        totalAddedStock += addedQty;

        if (existing.length > 0) {
          const { p_id, v_id } = existing[0];
          targetProductId = p_id;
          await db.query(
            "UPDATE product_variants SET stock = stock + ?, price = ?, cost = ? WHERE id = ?",
            [addedQty, price, cost, v_id]
          );
        } else {
          if (!targetProductId) {
            const [newP] = await db.query(
              "INSERT INTO products (organization_id, name, category_id, price, cost, stock, unit, image_url, cost_breakdown) VALUES (?,?,?,?,?,0,?,?,?)",
              [
                org_id,
                name,
                category_id,
                price,
                cost,
                unit,
                finalImage,
                cost_breakdown,
              ]
            );
            targetProductId = newP.insertId;
          }
          await db.query(
            "INSERT INTO product_variants (product_id, name, price, cost, stock) VALUES (?,?,?,?,?)",
            [targetProductId, v.name, price, cost, addedQty]
          );
        }
      }

      if (targetProductId) {
        await db.query(
          "UPDATE products SET stock = stock + ?, unit = ?, cost_breakdown = ?, price = ?, cost = ? WHERE id = ?",
          [totalAddedStock, unit, cost_breakdown, price, cost, targetProductId]
        );

        await saveLogAndLedgerPromise(
          org_id,
          targetProductId,
          totalAddedStock,
          cost,
          price,
          `ผลิตเพิ่ม: ${name} (รวมทุกขนาด)`,
          finalDate
        );
      }
    } else {
      const addedQty = stock;
      const [existingProd] = await db.query(
        "SELECT id FROM products WHERE name = ? AND (category_id = ? OR category_id IS NULL) AND organization_id = ?",
        [name, category_id, org_id]
      );

      if (existingProd.length > 0) {
        const pId = existingProd[0].id;
        await db.query(
          "UPDATE products SET stock = stock + ?, price = ?, cost = ?, unit = ?, cost_breakdown = ? WHERE id = ?",
          [addedQty, price, cost, unit, cost_breakdown, pId]
        );
        await saveLogAndLedgerPromise(
          org_id,
          pId,
          addedQty,
          cost,
          price,
          `ผลิตเพิ่ม: ${name}`,
          finalDate
        );
      } else {
        const [newP] = await db.query(
          "INSERT INTO products (organization_id, name, category_id, price, cost, stock, unit, image_url, cost_breakdown) VALUES (?,?,?,?,?,?,?,?,?)",
          [
            org_id,
            name,
            category_id,
            price,
            cost,
            addedQty,
            unit,
            finalImage,
            cost_breakdown,
          ]
        );
        await saveLogAndLedgerPromise(
          org_id,
          newP.insertId,
          addedQty,
          cost,
          price,
          `ผลิตสินค้าใหม่: ${name}`,
          finalDate
        );
      }
    }
    res.json({ message: "Process Completed Successfully" });
  } catch (error) {
    console.error("❌ API Error:", error);
    res.status(500).json({
      message: "เกิดข้อผิดพลาดในการบันทึกข้อมูล",
      error: error.message,
    });
  }
});

// ✅ ฟังก์ชันช่วยบันทึก Log
async function saveLogAndLedgerPromise(
  org_id,
  product_id,
  qty,
  cost,
  price,
  note,
  finalDate
) {
  const safeCost = parseFloat(cost) || 0;
  const safeQty = parseInt(qty) || 0;
  const totalCost = safeCost * safeQty;
  const safeNote = String(note).substring(0, 40);

  try {
    await db.query(
      "INSERT INTO stock_logs (organization_id, product_id, type, quantity, note, transaction_date) VALUES (?, ?, 'RESTOCK', ?, ?, ?)",
      [org_id, product_id, safeQty, safeNote, finalDate]
    );
  } catch (e) {
    console.error("❌ Stock Log Error:", e.sqlMessage || e.message);
  }

  if (totalCost > 0) {
    const shortRefNo = `P${product_id}-${Math.floor(Math.random() * 1000)}`;
    try {
      await db.query(
        "INSERT INTO ledger (organization_id, transaction_date, description, category, reference_no, debit, credit) VALUES (?, ?, ?, 'ค่าวัตถุดิบ/ผลิต', ?, 0, ?)",
        [org_id, finalDate, safeNote, shortRefNo, totalCost]
      );
    } catch (ledgerErr) {
      console.error("❌ Ledger Error:", ledgerErr.sqlMessage || ledgerErr.message);
    }
  }
}

app.post("/api/products/restock", (req, res) => {
  const { org_id, product_name, variant_name, add_stock, new_cost, new_price } =
    req.body;
  const transactionDate = getMySQLDate();
  pool.query(
    "SELECT id FROM products WHERE organization_id = ? AND name = ?",
    [org_id, product_name],
    (err, products) => {
      if (!products || products.length === 0)
        return res.status(404).json({ message: "Not found" });
      const productId = products[0].id;
      pool.query(
        "UPDATE products SET stock = stock + ?, cost = ?, price = ? WHERE id = ?",
        [add_stock, new_cost, new_price, productId]
      );
      if (variant_name) {
        pool.query(
          "UPDATE product_variants SET stock = stock + ? WHERE product_id = ? AND name = ?",
          [add_stock, productId, variant_name]
        );
      }
      saveLogAndLedger(
        org_id,
        productId,
        add_stock,
        new_cost,
        new_price,
        `เติมสต็อก: ${product_name} ${variant_name ? "(" + variant_name + ")" : ""}`,
        transactionDate,
        res
      );
    }
  );
});

app.put("/api/products/:id", upload.single("image"), (req, res) => {
  const { id } = req.params;
  const { name, category_id, price, cost, stock, unit, image_url, org_id } =
    req.body;

  let finalImage = null;
  if (req.file) {
    finalImage = req.file.filename;
  } else {
    finalImage = image_url;
    if (finalImage && finalImage.includes("/uploads/")) {
      finalImage = finalImage.split("/uploads/")[1];
    }
  }

  const finalCatId = category_id && category_id !== "null" ? category_id : null;

  const sql = `UPDATE products SET name=?, category_id=?, price=?, cost=?, stock=?, unit=?, image_url=? WHERE id=? AND organization_id=?`;

  pool.query(
    sql,
    [name, finalCatId, price, cost, stock, unit, finalImage, id, org_id],
    (err, result) => {
      if (err) return res.status(500).send(err);
      if (result.affectedRows === 0) {
        return res
          .status(404)
          .json({ message: "ไม่พบสินค้า หรือ Org ID ไม่ตรง" });
      }
      res.json({ message: "Updated" });
    }
  );
});

app.delete("/api/products/:id", (req, res) => {
  const { id } = req.params;
  const { org_id } = req.query;
  pool.query("DELETE FROM product_variants WHERE product_id = ?", [id], () => {
    pool.query(
      "DELETE FROM products WHERE id = ? AND organization_id = ?",
      [id, org_id],
      (err) => {
        if (err) return res.status(500).send(err);
        res.send("Deleted");
      }
    );
  });
});

function saveLogAndLedger(
  org_id,
  product_id,
  qty,
  cost,
  price,
  note,
  transactionDate,
  res
) {
  const finalDate = transactionDate || getMySQLDate();
  pool.query(
    "INSERT INTO stock_logs (organization_id, product_id, type, quantity, note, transaction_date) VALUES (?, ?, 'RESTOCK', ?, ?, ?)",
    [org_id, product_id, qty, note, finalDate],
    () => {
      const totalCost = Number(cost) * Number(qty);
      if (totalCost > 0) {
        const refNo = `RESTOCK-${product_id}`;
        pool.query(
          `INSERT INTO ledger (organization_id, transaction_date, description, category, reference_no, debit, credit) VALUES (?, ?, ?, 'ค่าวัตถุดิบ/ผลิต', ?, 0, ?)`,
          [org_id, finalDate, note, refNo, totalCost],
          () => {
            res.json({ message: "Success" });
          }
        );
      } else {
        res.json({ message: "Success" });
      }
    }
  );
}

// ==========================================
// 📝 Stock Logs & Transactions
// ==========================================

app.get("/api/stock-logs", (req, res) => {
  const { org_id } = req.query;
  const sql = `
    SELECT l.*, p.name AS product_name, p.image_url, c.name AS category_name
    FROM stock_logs l 
    LEFT JOIN products p ON l.product_id = p.id 
    LEFT JOIN product_categories c ON p.category_id = c.id
    WHERE l.organization_id = ? 
    ORDER BY l.transaction_date DESC
  `;
  pool.query(sql, [org_id], (err, results) => {
    if (err) return res.status(500).json(err);
    const logs = results.map((l) => ({
      ...l,
      image_url: l.image_url ? `/uploads/${l.image_url}` : null,
    }));
    res.json(logs);
  });
});

// ==========================================
// 🛒 Orders & Sales
// ==========================================

app.post("/api/orders", (req, res) => {
  const {
    org_id,
    user_id,
    customer_name,
    payment_method,
    channel,
    total_amount,
    items,
    sale_date,
  } = req.body;

  if (!org_id || total_amount === undefined || total_amount === null) {
    return res.status(400).json({ message: "Data incomplete" });
  }

  pool.getConnection((err, conn) => {
    if (err) return res.status(500).json({ message: "DB Connection Error" });

    conn.beginTransaction(async (err) => {
      if (err) {
        conn.release();
        return res.status(500).json({ message: "Transaction Error" });
      }

      try {
        const finalDate = sale_date || getMySQLDate();

        const sqlOrder = `INSERT INTO orders (organization_id, user_id, customer_name, payment_method, channel, total_amount, order_date) VALUES (?, ?, ?, ?, ?, ?, ?)`;
        const [orderResult] = await conn
          .promise()
          .query(sqlOrder, [
            org_id,
            user_id || 0,
            customer_name || "ทั่วไป",
            payment_method,
            channel,
            total_amount,
            finalDate,
          ]);
        const orderId = orderResult.insertId;

        const itemPromises = items.map((item) => {
          const sqlItem =
            "INSERT INTO order_items (order_id, product_id, quantity, unit_price, unit_cost) VALUES (?, ?, ?, ?, ?)";
          const p1 = conn
            .promise()
            .query(sqlItem, [
              orderId,
              item.product_id,
              item.quantity,
              item.price,
              item.cost,
            ]);

          const p2 = conn
            .promise()
            .query(
              "UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?",
              [item.quantity, item.product_id]
            );

          const logNote =
            item.price <= 0.01
              ? `ขาย Order #${orderId} (แจกฟรี/ทดลอง)`
              : `ขาย Order #${orderId}`;
          const p3 = conn
            .promise()
            .query(
              "INSERT INTO stock_logs (organization_id, product_id, type, quantity, note, transaction_date) VALUES (?, ?, 'SALE', ?, ?, ?)",
              [org_id, item.product_id, item.quantity, logNote, finalDate]
            );

          return Promise.all([p1, p2, p3]);
        });

        await Promise.all(itemPromises);

        const incomeAmount = parseFloat(total_amount);
        if (incomeAmount >= 0) {
          const ledgerDesc =
            incomeAmount <= 0.01
              ? `แจกสินค้าทดลอง Order #${orderId}`
              : `รายรับจากการขาย Order #${orderId}`;
          const sqlLedger = `INSERT INTO ledger (organization_id, transaction_date, description, category, reference_no, debit, credit) VALUES (?, ?, ?, 'รายรับ (ขายสินค้า)', ?, ?, 0)`;
          await conn
            .promise()
            .query(sqlLedger, [
              org_id,
              finalDate,
              ledgerDesc,
              `ORD-${orderId}`,
              incomeAmount,
            ]);
        }

        conn.commit((err) => {
          conn.release();
          if (err) return res.status(500).json({ message: "Commit Error" });
          res.json({ message: "Success", orderId });
        });
      } catch (error) {
        conn.rollback(() => {
          conn.release();
          res.status(500).json({ message: "Failed", error: error.message });
        });
      }
    });
  });
});

app.get("/api/orders", (req, res) => {
  const { org_id } = req.query;
  pool.query(
    "SELECT * FROM orders WHERE organization_id = ? ORDER BY order_date DESC",
    [org_id],
    (err, results) => res.json(results)
  );
});

// ==========================================
// 📒 General Ledger APIs
// ==========================================

app.get("/api/ledger", (req, res) => {
  const { org_id } = req.query;
  const sql =
    "SELECT * FROM ledger WHERE organization_id = ? ORDER BY transaction_date DESC, id DESC";
  pool.query(sql, [org_id], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post("/api/ledger", (req, res) => {
  const {
    transaction_date,
    description,
    category,
    reference_no,
    debit,
    credit,
    organization_id,
  } = req.body;
  const finalDate = getMySQLDate(transaction_date);
  const sql =
    "INSERT INTO ledger (organization_id, transaction_date, description, category, reference_no, debit, credit) VALUES (?, ?, ?, ?, ?, ?, ?)";
  pool.query(
    sql,
    [
      organization_id,
      finalDate,
      description,
      category,
      reference_no,
      debit,
      credit,
    ],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Saved", id: result.insertId });
    }
  );
});

app.put("/api/ledger/:id", (req, res) => {
  const { id } = req.params;
  const { transaction_date, description, category, debit, credit } = req.body;
  const finalDate = getMySQLDate(transaction_date);
  const sql = `UPDATE ledger SET transaction_date=?, description=?, category=?, debit=?, credit=? WHERE id=?`;
  pool.query(
    sql,
    [finalDate, description, category, debit, credit, id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json({ message: "Updated" });
    }
  );
});

app.delete("/api/ledger/:id", (req, res) => {
  pool.query("DELETE FROM ledger WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Deleted" });
  });
});

app.get("/api/transactions", (req, res) => {
  const { org_id } = req.query;
  const sql = `
    SELECT 
      oi.id, o.order_date as transaction_date, p.name as product, p.category_id, c.name as category, 
      oi.quantity, oi.unit_cost as cost, oi.unit_price as price, (oi.unit_price * oi.quantity) as total_sales
    FROM orders o
    JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN products p ON oi.product_id = p.id
    LEFT JOIN product_categories c ON p.category_id = c.id
    WHERE o.organization_id = ?
    ORDER BY o.order_date DESC
  `;
  pool.query(sql, [org_id], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// ==========================================
// 👑 Admin APIs
// ==========================================

app.get("/api/admin/users", (req, res) => {
  const sql = `
    SELECT u.id, u.username, u.role, u.organization_id, o.name as org_name 
    FROM users u 
    JOIN organizations o ON u.organization_id = o.id 
    ORDER BY u.id DESC
  `;
  pool.query(sql, (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.put("/api/admin/users/:id", async (req, res) => {
  const { id } = req.params;
  const { username, org_name, password } = req.body;

  pool.getConnection(async (err, conn) => {
    if (err) return res.status(500).json({ message: "DB Error" });
    try {
      await conn.promise().beginTransaction();
      const [userRows] = await conn
        .promise()
        .query("SELECT organization_id FROM users WHERE id = ?", [id]);
      if (userRows.length === 0) {
        conn.release();
        return res.status(404).json({ message: "User not found" });
      }
      const orgId = userRows[0].organization_id;
      await conn
        .promise()
        .query("UPDATE organizations SET name = ? WHERE id = ?", [
          org_name,
          orgId,
        ]);
      let updateUserSql = "UPDATE users SET username = ? WHERE id = ?";
      let updateParams = [username, id];
      if (password && password.trim() !== "") {
        const hashedPassword = await bcrypt.hash(password, 10);
        updateUserSql =
          "UPDATE users SET username = ?, password = ? WHERE id = ?";
        updateParams = [username, hashedPassword, id];
      }
      await conn.promise().query(updateUserSql, updateParams);
      await conn.promise().commit();
      conn.release();
      res.json({ message: "Updated successfully" });
    } catch (error) {
      await conn.promise().rollback();
      conn.release();
      res.status(500).json({ message: "Update failed", error });
    }
  });
});

app.get("/api/orders/:id/items", (req, res) => {
  const { id } = req.params;
  const sql = `
    SELECT oi.*, p.name as product_name, p.image_url, p.unit
    FROM order_items oi
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `;
  pool.query(sql, [id], (err, results) => {
    if (err) return res.status(500).json(err);
    const items = results.map((item) => ({
      ...item,
      image_url: item.image_url ? `/uploads/${item.image_url}` : null,
    }));
    res.json(items);
  });
});

app.delete("/api/admin/users/:id", (req, res) => {
  pool.query("DELETE FROM users WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: "Deleted" });
  });
});

// ==========================================
// 📈 Forecast & Production Recommendation (MOCK)
// ใช้วิธีค่าเฉลี่ยตามวันในสัปดาห์ของ 8 สัปดาห์ล่าสุด เป็นข้อมูลตัวอย่าง
// ระหว่างรอเชื่อมโมเดล XGBoost (FastAPI) จริงในขั้นถัดไป
// ==========================================
app.get("/api/forecast/recommendations", async (req, res) => {
  const { org_id } = req.query;
  if (!org_id) return res.status(400).json({ message: "org_id is required" });

  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  try {
    const [rows] = await db.query(
      `SELECT DATE_FORMAT(o.order_date, '%Y-%m-%d') AS d, oi.product_id, SUM(oi.quantity) AS qty
       FROM orders o JOIN order_items oi ON oi.order_id = o.id
       WHERE o.organization_id = ? AND o.order_date >= DATE_SUB(
         (SELECT MAX(order_date) FROM orders WHERE organization_id = ?), INTERVAL 56 DAY)
       GROUP BY d, oi.product_id ORDER BY d`,
      [org_id, org_id]
    );
    const [products] = await db.query(
      `SELECT p.id, p.name, p.unit, p.stock,
        COALESCE((SELECT SUM(quantity) FROM production_batches pb
                  WHERE pb.product_id = p.id AND pb.status = 'in_progress'), 0) AS in_progress
       FROM products p WHERE p.organization_id = ?
         AND EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.id)
       ORDER BY p.id`,
      [org_id]
    );
    if (rows.length === 0 || products.length === 0) {
      return res.json({ is_mock: true, products: [], history: [], forecast: [], metrics: [] });
    }

    const lastDate = new Date(rows[rows.length - 1].d + "T00:00:00");
    const byProduct = {};
    const totalByDate = {};
    rows.forEach((r) => {
      const q = Number(r.qty);
      (byProduct[r.product_id] = byProduct[r.product_id] || {})[r.d] = q;
      totalByDate[r.d] = (totalByDate[r.d] || 0) + q;
    });

    // ค่าเฉลี่ยตามวันในสัปดาห์ (0=อาทิตย์) ต่อสินค้า
    const dowAvg = {};
    products.forEach((p) => {
      const sums = Array(7).fill(0), cnt = Array(7).fill(0);
      Object.entries(byProduct[p.id] || {}).forEach(([d, q]) => {
        const w = new Date(d + "T00:00:00").getDay();
        sums[w] += q; cnt[w] += 1;
      });
      dowAvg[p.id] = sums.map((s, i) => (cnt[i] ? s / cnt[i] : 0));
    });

    const forecastDaily = [];
    const perProduct = {};
    products.forEach((p) => (perProduct[p.id] = { f7: 0, f30: 0, forecast: [] }));
    for (let i = 1; i <= 30; i++) {
      const day = new Date(lastDate);
      day.setDate(day.getDate() + i);
      const dayStr = fmt(day);
      let total = 0;
      products.forEach((p) => {
        const v = dowAvg[p.id][day.getDay()];
        total += v;
        perProduct[p.id].f30 += v;
        if (i <= 7) perProduct[p.id].f7 += v;
        perProduct[p.id].forecast.push({ date: dayStr, qty: Math.round(v) });
      });
      forecastDaily.push({ date: dayStr, qty: Math.round(total) });
    }

    const sortedDates = Object.keys(totalByDate).sort().slice(-60);
    const history = sortedDates.map((d) => ({ date: d, qty: totalByDate[d] }));

    const result = products.map((p) => {
      const stock = Number(p.stock), inProg = Number(p.in_progress);
      const f7 = Math.round(perProduct[p.id].f7), f30 = Math.round(perProduct[p.id].f30);
      const prodHist = sortedDates.map((d) => ({
        date: d,
        qty: (byProduct[p.id] && byProduct[p.id][d]) ? byProduct[p.id][d] : 0,
      }));
      return {
        product_id: p.id, name: p.name, unit: p.unit,
        stock, in_progress: inProg, forecast_7: f7, forecast_30: f30,
        recommend_7: Math.max(0, f7 - (stock + inProg)),
        recommend_30: Math.max(0, f30 - (stock + inProg)),
        history: prodHist,
        forecast: perProduct[p.id].forecast,
      };
    });

    res.json({
      is_mock: true,
      method: "weekday-average (placeholder)",
      last_data_date: fmt(lastDate),
      products: result,
      history,
      forecast: forecastDaily,
      // ค่าตัวอย่างเพื่อวางตำแหน่งแสดงผล จะแทนด้วยผลเทรนจริงในขั้น 3
      metrics: [
        { model: "XGBoost Regression", mae: 3.2, rmse: 4.6 },
        { model: "Linear Regression (baseline)", mae: 4.9, rmse: 6.8 },
      ],
    });
  } catch (error) {
    console.error("GET /api/forecast/recommendations error:", error);
    res.status(500).json({ message: "Forecast failed", error: error.message });
  }
});

// ==========================================
// 🏭 Production Batches APIs (กำลังผลิต / เสร็จสิ้น)
// ==========================================

app.get("/api/production-batches", async (req, res) => {
  const { org_id, status } = req.query;
  if (!org_id) {
    return res.status(400).json({ message: "org_id is required" });
  }
  try {
    let sql = `
      SELECT pb.*, p.name AS product_name, p.unit, p.stock AS current_stock, p.price, p.cost
      FROM production_batches pb
      JOIN products p ON pb.product_id = p.id
      WHERE pb.organization_id = ?
    `;
    const params = [org_id];
    if (status === "in_progress" || status === "completed") {
      sql += " AND pb.status = ?";
      params.push(status);
    }
    sql += " ORDER BY (pb.status = 'in_progress') DESC, pb.started_at DESC, pb.id DESC";

    const [batches] = await db.query(sql, params);

    const [summary] = await db.query(
      `
      SELECT
        p.id AS product_id,
        p.name AS product_name,
        p.unit,
        p.stock AS current_stock,
        COALESCE(SUM(CASE WHEN pb.status = 'in_progress' THEN pb.quantity ELSE 0 END), 0) AS in_progress_qty,
        COALESCE(SUM(CASE WHEN pb.status = 'completed' THEN pb.quantity ELSE 0 END), 0) AS completed_qty
      FROM products p
      LEFT JOIN production_batches pb
        ON pb.product_id = p.id AND pb.organization_id = p.organization_id
      WHERE p.organization_id = ?
      GROUP BY p.id, p.name, p.unit, p.stock
      ORDER BY p.id ASC
      `,
      [org_id]
    );

    res.json({ batches, summary });
  } catch (error) {
    console.error("GET /api/production-batches error:", error);
    res.status(500).json({ message: "Failed to load production batches", error: error.message });
  }
});

app.post("/api/production-batches", async (req, res) => {
  const { org_id, product_id, quantity, note } = req.body;
  const qty = Number(quantity);
  if (!org_id || !product_id || !Number.isInteger(qty) || qty <= 0) {
    return res.status(400).json({ message: "ข้อมูลไม่ถูกต้อง (ต้องระบุสินค้าและจำนวนมากกว่า 0)" });
  }
  try {
    const [prodRows] = await db.query(
      "SELECT id FROM products WHERE id = ? AND organization_id = ?",
      [product_id, org_id]
    );
    if (prodRows.length === 0) {
      return res.status(404).json({ message: "ไม่พบสินค้าในกลุ่มนี้" });
    }
    const [result] = await db.query(
      "INSERT INTO production_batches (organization_id, product_id, quantity, status, note) VALUES (?, ?, ?, 'in_progress', ?)",
      [org_id, product_id, qty, note ? String(note).trim() : null]
    );
    res.status(201).json({ id: result.insertId, message: "บันทึกรายการกำลังผลิตสำเร็จ" });
  } catch (error) {
    console.error("POST /api/production-batches error:", error);
    res.status(500).json({ message: "ไม่สามารถบันทึกการผลิตได้", error: error.message });
  }
});

app.patch("/api/production-batches/:id/complete", async (req, res) => {
  const { id } = req.params;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      "SELECT * FROM production_batches WHERE id = ? FOR UPDATE",
      [id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ message: "ไม่พบรายการผลิต" });
    }
    const batch = rows[0];
    if (batch.status === "completed") {
      await conn.rollback();
      return res.status(400).json({ message: "รายการนี้เสร็จสิ้นไปแล้ว" });
    }

    await conn.query(
      "UPDATE production_batches SET status = 'completed', finished_at = NOW() WHERE id = ?",
      [id]
    );
    await conn.query(
      "UPDATE products SET stock = stock + ? WHERE id = ?",
      [batch.quantity, batch.product_id]
    );
    await conn.query(
      "INSERT INTO stock_logs (organization_id, product_id, type, quantity, note) VALUES (?, ?, 'ผลิตเพิ่ม', ?, ?)",
      [
        batch.organization_id,
        batch.product_id,
        batch.quantity,
        batch.note
          ? `ผลิตเสร็จสิ้น (#${batch.id}): ${batch.note}`
          : `ผลิตเสร็จสิ้น (#${batch.id})`,
      ]
    );

    await conn.commit();
    res.json({ message: "ยืนยันผลิตเสร็จสิ้นและเพิ่มสต็อกเรียบร้อย" });
  } catch (error) {
    await conn.rollback();
    console.error("PATCH /api/production-batches/:id/complete error:", error);
    res.status(500).json({ message: "อัปเดตสถานะไม่สำเร็จ", error: error.message });
  } finally {
    conn.release();
  }
});

app.delete("/api/production-batches/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.query(
      "SELECT status FROM production_batches WHERE id = ?",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: "ไม่พบรายการผลิต" });
    }
    if (rows[0].status === "completed") {
      return res.status(400).json({ message: "ไม่สามารถลบรายการที่ผลิตเสร็จสิ้นแล้วได้" });
    }
    await db.query("DELETE FROM production_batches WHERE id = ?", [id]);
    res.json({ message: "ยกเลิกรายการผลิตสำเร็จ" });
  } catch (error) {
    console.error("DELETE /api/production-batches/:id error:", error);
    res.status(500).json({ message: "ลบรายการไม่สำเร็จ", error: error.message });
  }
});

// Fallback for React Router (SPA) & unknown API routes
app.use((req, res) => {
  if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) {
    return res.status(404).json({ message: "Endpoint not found" });
  }
  if (finalFrontendPath) {
    return res.sendFile(path.join(finalFrontendPath, "index.html"));
  }
  return res.status(404).send("server running...");
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});