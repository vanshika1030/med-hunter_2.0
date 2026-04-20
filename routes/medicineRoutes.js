const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/auth");
const {
  addMedicine,
  getMyMedicines,
  updateMedicine,
  deleteMedicine,
  scanBarcode,
  addMedicineByBarcode,
} = require("../controllers/medicineController");

router.use(protect, authorize("shopowner"));

router.post("/", addMedicine);
router.get("/my", getMyMedicines);
router.put("/:id", updateMedicine);
router.delete("/:id", deleteMedicine);
router.post("/scan-barcode", scanBarcode);
router.post("/add-by-barcode", addMedicineByBarcode);

module.exports = router;

