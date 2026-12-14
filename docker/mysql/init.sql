CREATE DATABASE IF NOT EXISTS `dexa_auth`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS `dexa_employee`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS `dexa_attendance`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON `dexa_auth`.* TO 'dexa_user'@'%';
GRANT ALL PRIVILEGES ON `dexa_employee`.* TO 'dexa_user'@'%';
GRANT ALL PRIVILEGES ON `dexa_attendance`.* TO 'dexa_user'@'%';
FLUSH PRIVILEGES;
