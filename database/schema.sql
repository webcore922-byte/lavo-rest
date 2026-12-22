-- LAVO Restaurant - database schema + sample data (MySQL / MariaDB in XAMPP)
-- phpMyAdmin: create an empty database named lavo_restaurant, click it, then Import this file.
-- Command line:  mysql -u root < schema.sql

CREATE DATABASE IF NOT EXISTS lavo_restaurant CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lavo_restaurant;

-- Re-running this file starts again from clean tables
DROP TABLE IF EXISTS reservations;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS `tables`;

CREATE TABLE menu_items (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name      VARCHAR(100) NOT NULL,
  section   ENUM('Starters','Mains','Desserts','Drinks') NOT NULL,
  price     DECIMAL(8,2) NOT NULL,
  available TINYINT(1)   NOT NULL DEFAULT 1,
  image_url VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_menu_name (name)
) ENGINE=InnoDB;

CREATE TABLE `tables` (
  id     INT UNSIGNED      NOT NULL AUTO_INCREMENT,
  number SMALLINT UNSIGNED NOT NULL,
  seats  TINYINT UNSIGNED  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_table_number (number)
) ENGINE=InnoDB;

-- One table has many reservations
CREATE TABLE reservations (
  id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  table_id INT UNSIGNED NOT NULL,
  name     VARCHAR(100) NOT NULL,
  phone    VARCHAR(20)  NOT NULL,
  date     DATE         NOT NULL,
  time     TIME         NOT NULL,
  guests   TINYINT UNSIGNED NOT NULL,
  status   ENUM('reserved','seated','cancelled') NOT NULL DEFAULT 'reserved',
  PRIMARY KEY (id),
  KEY idx_res_slot (table_id, date, time),
  CONSTRAINT fk_res_table FOREIGN KEY (table_id) REFERENCES `tables` (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE messages (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name       VARCHAR(100) NOT NULL,
  email      VARCHAR(150) NOT NULL,
  message    TEXT         NOT NULL,
  is_read    TINYINT(1)   NOT NULL DEFAULT 0,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------- sample data
INSERT INTO menu_items (name, section, price, available, image_url) VALUES
('Truffle Burrata',      'Starters', 18.00, 1, 'images/placeholder.svg'),
('Seared Scallops',      'Starters', 26.00, 1, 'images/placeholder.svg'),
('Wagyu Ribeye',         'Mains',    58.00, 1, 'images/placeholder.svg'),
('Saffron Risotto',      'Mains',    34.00, 1, 'images/placeholder.svg'),
('Roasted Salmon',       'Mains',    36.00, 0, 'images/placeholder.svg'),
('Tiramisu',             'Desserts', 14.00, 1, 'images/placeholder.svg'),
('Burnt Honey Tart',     'Desserts', 13.00, 0, 'images/placeholder.svg'),
('Smoked Old Fashioned', 'Drinks',   16.00, 1, 'images/placeholder.svg'),
('Mint Lemonade',        'Drinks',    8.00, 1, 'images/placeholder.svg');

INSERT INTO `tables` (number, seats) VALUES (1, 2), (2, 2), (3, 4), (4, 4), (5, 4), (6, 6), (7, 6), (8, 8);

-- Dates are relative to today, so the dashboard always has "today" data
INSERT INTO reservations (table_id, name, phone, date, time, guests, status) VALUES
(3, 'Ahmed Hassan', '01001112233', CURDATE(),                          '19:00:00', 4, 'reserved'),
(1, 'Mona Ali',     '01112223344', CURDATE(),                          '20:00:00', 2, 'seated'),
(6, 'Sara Nour',    '01223334455', CURDATE(),                          '21:00:00', 6, 'reserved'),
(4, 'Karim Fathy',  '01004445566', DATE_ADD(CURDATE(), INTERVAL 1 DAY), '20:00:00', 3, 'reserved'),
(1, 'Layla Hany',   '01556667788', DATE_ADD(CURDATE(), INTERVAL 1 DAY), '21:00:00', 2, 'cancelled'),
(3, 'Sara Mostafa', '01001234567', DATE_ADD(CURDATE(), INTERVAL 8 DAY), '20:00:00', 4, 'reserved'),
(8, 'Omar Said',     '01008889900', DATE_ADD(CURDATE(), INTERVAL 15 DAY),'21:00:00', 8, 'reserved');

INSERT INTO messages (name, email, message, is_read, created_at) VALUES
('Nadia Salem',  'nadia@example.com',   'Hello, I would like to book the private room for a birthday dinner of 12 people.', 0, NOW()),
('Youssef Adel', 'youssef@example.com', 'Does the saffron risotto contain any nuts? My daughter has an allergy.',           0, DATE_SUB(NOW(), INTERVAL 1 DAY)),
('Hana Mahmoud', 'hana@example.com',    'We had a wonderful evening last Friday. Please thank the whole team!',             1, DATE_SUB(NOW(), INTERVAL 2 DAY)),
('Tarek Samy',   'tarek@example.com',   'I think I left a grey jacket near table 4 on Saturday night.',                     1, DATE_SUB(NOW(), INTERVAL 4 DAY)),
('Dina Farouk',  'dina@example.com',    'Do you have vegetarian options on the tasting menu?',                              0, DATE_SUB(NOW(), INTERVAL 5 DAY));
