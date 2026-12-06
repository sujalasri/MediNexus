USE medinexus;

-- Sample Medicines
INSERT INTO medicines
(name, category, price, quantity, expiry_date, supplier, status)
VALUES
('Paracetamol', 'Tablets', 35.00, 51, '2027-08-12', 'Medplus', 'Active'),
('Test Medicine', 'Tablets', 20.00, 3, '2026-11-29', 'Test Supplier', 'Active'),
('Alex Syrup', 'Syrup', 120.00, 20, '2027-05-15', 'Glenmark', 'Active'),
('Systane Ultra', 'Eye Drops', 250.00, 15, '2027-09-20', 'Alcon', 'Active');

-- Sample Activity
INSERT INTO activity_logs
(activity_type, description)
VALUES
('Medicine', 'Sample medicine records added'),
('Stock', 'Initial stock records created');