CREATE TABLE IF NOT EXISTS tasks (
    id BIGSERIAL PRIMARY KEY,
    task_id VARCHAR(40),
    task_name VARCHAR(255) NOT NULL,
    task_description TEXT NOT NULL,
    assigned_by VARCHAR(255) NOT NULL,
    assigned_to VARCHAR(255),
    status VARCHAR(40) NOT NULL DEFAULT 'Not Started',
    priority VARCHAR(40) NOT NULL DEFAULT 'Medium',
    due_date VARCHAR(30),
    date_assigned VARCHAR(30),
    remarks TEXT,
    created_on VARCHAR(30)
);

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS task_id VARCHAR(40);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(255);
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS date_assigned VARCHAR(30);
