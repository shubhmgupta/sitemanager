ALTER TABLE transactions ADD COLUMN created_by INT NULL;
ALTER TABLE transactions ADD FOREIGN KEY (created_by) REFERENCES users(id);
