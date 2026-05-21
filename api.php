<?php
// Set headers for API response
header('Content-Type: application/json');
// Configuration: Change this to 'mysql' to use MySQL instead of SQLite.
// If using MySQL, fill in your database credentials.
$DB_TYPE = 'mysql'; // 'sqlite' or 'mysql'
// MySQL Credentials (only used if $DB_TYPE is 'mysql')
$MYSQL_HOST = 'localhost';
$MYSQL_DB   = 'employee_db';
$MYSQL_USER = 'root';
$MYSQL_PASS = '';
try {
    if ($DB_TYPE === 'sqlite') {
        // Creates a file named database.sqlite in the same directory
        $pdo = new PDO('sqlite:database.sqlite');
    } else {
        $dsn = "mysql:host=$MYSQL_HOST;dbname=$MYSQL_DB;charset=utf8mb4";
        $pdo = new PDO($dsn, $MYSQL_USER, $MYSQL_PASS);
    }
    
    // Set error mode
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    // Initialize Database Table (Auto-create if not exists)
    $createTableQuery = "
        CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            gender VARCHAR(10) DEFAULT 'M',
            email VARCHAR(100) NOT NULL,
            phone VARCHAR(50) DEFAULT '',
            position VARCHAR(100) NOT NULL,
            salary DECIMAL(10, 2) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ";
    $pdo->exec($createTableQuery);
    // Try to add phone column if the table already existed without it
    try {
        $pdo->exec("ALTER TABLE employees ADD COLUMN phone VARCHAR(50) DEFAULT ''");
    } catch (PDOException $e) { }
    // Try to add gender column if the table already existed without it
    try {
        $pdo->exec("ALTER TABLE employees ADD COLUMN gender VARCHAR(10) DEFAULT 'M'");
    } catch (PDOException $e) { }
} catch (PDOException $e) {
    echo json_encode(['success' => false, 'message' => 'Database connection failed: ' . $e->getMessage()]);
    exit;
}
// Handle request
$action = $_POST['action'] ?? '';
switch ($action) {
    case 'insert':
        $name = $_POST['name'] ?? '';
        $gender = $_POST['gender'] ?? 'M';
        $email = $_POST['email'] ?? '';
        $phone = $_POST['phone'] ?? '';
        $position = $_POST['position'] ?? '';
        $salary = $_POST['salary'] ?? '';
        if (!$name || !$email || !$phone || !$position || !$salary) {
            echo json_encode(['success' => false, 'message' => 'All fields are required.']);
            exit;
        }
        // Calculate ID
        $minId = ($gender === 'F') ? 200000 : 100000;
        $maxId = ($gender === 'F') ? 299999 : 199999;
        
        $stmt = $pdo->prepare("SELECT MAX(id) FROM employees WHERE id >= ? AND id <= ?");
        $stmt->execute([$minId, $maxId]);
        $lastId = $stmt->fetchColumn();
        
        $newId = $lastId ? (int)$lastId + 1 : $minId + 1;
        $stmt = $pdo->prepare("INSERT INTO employees (id, name, gender, email, phone, position, salary) VALUES (?, ?, ?, ?, ?, ?, ?)");
        try {
            $stmt->execute([$newId, $name, $gender, $email, $phone, $position, $salary]);
            echo json_encode(['success' => true]);
        } catch (PDOException $e) {
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
        break;
    case 'delete':
        $id = $_POST['id'] ?? '';
        if (!$id) {
            echo json_encode(['success' => false, 'message' => 'Employee ID required.']);
            exit;
        }
        $stmt = $pdo->prepare("DELETE FROM employees WHERE id = ?");
        $stmt->execute([$id]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Employee not found.']);
        }
        break;
    case 'search':
        $query = $_POST['query'] ?? '';
        $searchTerm = "%$query%";
        
        $stmt = $pdo->prepare("SELECT * FROM employees WHERE name LIKE ? OR position LIKE ?");
        $stmt->execute([$searchTerm, $searchTerm]);
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode(['success' => true, 'data' => $results]);
        break;
    case 'get':
        $id = $_POST['id'] ?? '';
        $stmt = $pdo->prepare("SELECT * FROM employees WHERE id = ?");
        $stmt->execute([$id]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($result) {
            echo json_encode(['success' => true, 'data' => $result]);
        } else {
            echo json_encode(['success' => false, 'message' => 'Employee not found']);
        }
        break;
    case 'update':
        $id = $_POST['id'] ?? '';
        $name = $_POST['name'] ?? '';
        $gender = $_POST['gender'] ?? 'M';
        $email = $_POST['email'] ?? '';
        $phone = $_POST['phone'] ?? '';
        $position = $_POST['position'] ?? '';
        $salary = $_POST['salary'] ?? '';
        $stmt = $pdo->prepare("UPDATE employees SET name = ?, gender = ?, email = ?, phone = ?, position = ?, salary = ? WHERE id = ?");
        try {
            $stmt->execute([$name, $gender, $email, $phone, $position, $salary, $id]);
            echo json_encode(['success' => true]);
        } catch (PDOException $e) {
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
        break;
    case 'getAll':
        $stmt = $pdo->query("SELECT * FROM employees ORDER BY id DESC");
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['success' => true, 'data' => $results]);
        break;
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action.']);
        break;
}
?>
