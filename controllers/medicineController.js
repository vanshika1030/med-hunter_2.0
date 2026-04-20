const Medicine = require("../models/Medicine");
const Shop = require("../models/Shop");

exports.addMedicine = async (req, res) => {
  try {
    const { name, manufacturer, batchNumber, expiryDate, price, stock, description, barcode } =
      req.body;

    if (!name || price === undefined || stock === undefined) {
      return res
        .status(400)
        .json({ message: "Name, price, and stock are required" });
    }

    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) {
      return res.status(404).json({ message: "Shop not found for this user" });
    }

    const medicine = await Medicine.create({
      shop: shop._id,
      name,
      manufacturer,
      batchNumber,
      expiryDate,
      price,
      stock,
      description,
      barcode: barcode || "",
    });

    res.status(201).json(medicine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMyMedicines = async (req, res) => {
  try {
    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) {
      return res.status(404).json({ message: "Shop not found for this user" });
    }

    const medicines = await Medicine.find({ shop: shop._id }).sort({
      name: 1,
    });

    res.json({ count: medicines.length, medicines });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateMedicine = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) {
      return res.status(404).json({ message: "Shop not found for this user" });
    }

    const medicine = await Medicine.findOne({ _id: id, shop: shop._id });
    if (!medicine) {
      return res
        .status(404)
        .json({ message: "Medicine not found in your shop" });
    }

    const allowedFields = [
      "name",
      "manufacturer",
      "batchNumber",
      "expiryDate",
      "price",
      "stock",
      "description",
      "barcode",
    ];
    allowedFields.forEach((field) => {
      if (updates[field] !== undefined) {
        medicine[field] = updates[field];
      }
    });

    await medicine.save();

    res.json(medicine);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteMedicine = async (req, res) => {
  try {
    const { id } = req.params;

    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) {
      return res.status(404).json({ message: "Shop not found for this user" });
    }

    const medicine = await Medicine.findOneAndDelete({
      _id: id,
      shop: shop._id,
    });
    if (!medicine) {
      return res
        .status(404)
        .json({ message: "Medicine not found in your shop" });
    }

    res.json({ message: "Medicine deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Scan a barcode and look up medicine in the shopkeeper's inventory
exports.scanBarcode = async (req, res) => {
  try {
    const barcode = req.body?.barcode?.trim();

    if (!barcode) {
      return res.status(400).json({ message: "Barcode is required" });
    }

    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) {
      return res.status(404).json({ message: "Shop not found for this user" });
    }

    // Look for existing medicine with this barcode in the shopkeeper's shop
    const medicine = await Medicine.findOne({ barcode, shop: shop._id });

    if (medicine) {
      return res.json({
        found: true,
        medicine,
      });
    }

    // Also check if any medicine with this barcode exists in other shops
    const globalMedicine = await Medicine.findOne({ barcode });

    if (globalMedicine) {
      return res.json({
        found: false,
        suggestion: {
          name: globalMedicine.name,
          manufacturer: globalMedicine.manufacturer || "",
          description: globalMedicine.description || "",
          barcode: globalMedicine.barcode,
        },
        message: "Medicine found in database but not in your shop. Details pre-filled.",
      });
    }

    // Not found anywhere
    res.json({
      found: false,
      barcode,
      message: "No medicine found with this barcode. Please add details manually.",
    });
  } catch (error) {
    console.error("Barcode scan error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Quick-add by barcode: increment stock if exists, or create new
exports.addMedicineByBarcode = async (req, res) => {
  try {
    const { barcode, name, manufacturer, batchNumber, expiryDate, price, stock, description } =
      req.body;

    const cleanedBarcode = barcode?.trim();
    if (!cleanedBarcode) {
      return res.status(400).json({ message: "Barcode is required" });
    }

    if (!name) {
      return res.status(400).json({ message: "Medicine name is required" });
    }

    const shop = await Shop.findOne({ owner: req.user._id });
    if (!shop) {
      return res.status(404).json({ message: "Shop not found for this user" });
    }

    // Check if medicine with this barcode already exists in this shop
    let medicine = await Medicine.findOne({ barcode: cleanedBarcode, shop: shop._id });

    if (medicine) {
      // Medicine exists — increment stock
      medicine.stock += Number(stock) || 1;
      if (price !== undefined) medicine.price = Number(price);
      await medicine.save();

      return res.json({
        message: `Stock updated for "${medicine.name}". New stock: ${medicine.stock}`,
        medicine,
        updated: true,
      });
    }

    // Create new medicine with barcode
    medicine = await Medicine.create({
      shop: shop._id,
      name,
      manufacturer: manufacturer || "",
      batchNumber: batchNumber || "",
      expiryDate: expiryDate || undefined,
      price: Number(price) || 0,
      stock: Number(stock) || 1,
      description: description || "",
      barcode: cleanedBarcode,
    });

    res.status(201).json({
      message: "New medicine added via barcode",
      medicine,
      updated: false,
    });
  } catch (error) {
    console.error("Add by barcode error:", error);
    res.status(500).json({ message: error.message });
  }
};
