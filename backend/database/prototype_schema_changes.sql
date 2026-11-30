

CREATE TABLE IF NOT EXISTS group_spaces (
    id SERIAL PRIMARY KEY,
    group_type INT NOT NULL DEFAULT 0, -- 0 for private, 1 for public
    name TEXT NOT NULL,
    join_key TEXT NOT NULL UNIQUE, -- join code for private groups
    owner_user TEXT NOT NULL REFERENCES user_details(username) ON DELETE CASCADE,
    admin_list TEXT[] DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS group_space_membership (
    username TEXT REFERENCES user_details(username) ON DELETE CASCADE,
    group_id INT REFERENCES group_spaces(id) ON DELETE CASCADE,
    PRIMARY KEY (username, group_id)
);

CREATE TABLE IF NOT EXISTS group_goals (
    group_id INT REFERENCES group_spaces(id) ON DELETE CASCADE,
    goal_id SERIAL,
    goal_name TEXT NOT NULL,
    goal_description TEXT,
    goal_deadline TIMESTAMP,
    goal_scope TEXT DEFAULT 'EVERYONE',
    PRIMARY KEY (group_id, goal_id)
);

CREATE TABLE IF NOT EXISTS group_goal_completions (
    group_id INT NOT NULL,
    goal_id INT NOT NULL,
    username TEXT NOT NULL REFERENCES user_details(username) ON DELETE CASCADE,
    completed_at TIMESTAMP DEFAULT now(),
    PRIMARY KEY (group_id, goal_id, username),
    FOREIGN KEY (group_id, goal_id) REFERENCES group_goals(group_id, goal_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS group_invites (
    group_id INT NOT NULL REFERENCES group_spaces(id) ON DELETE CASCADE,
    invited_username TEXT NOT NULL REFERENCES user_details(username) ON DELETE CASCADE,
    invited_by TEXT REFERENCES user_details(username) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT now(),
    PRIMARY KEY (group_id, invited_username)
);

CREATE TABLE IF NOT EXISTS group_tasks (
    task_id SERIAL PRIMARY KEY,
    group_id INT NOT NULL REFERENCES group_spaces(id) ON DELETE CASCADE,
    created_by TEXT NOT NULL REFERENCES user_details(username) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS group_events (
    event_id SERIAL PRIMARY KEY,
    group_id INT NOT NULL REFERENCES group_spaces(id) ON DELETE CASCADE,
    created_by TEXT NOT NULL REFERENCES user_details(username) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT '',
    priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed BOOLEAN DEFAULT FALSE,
    difficulty TEXT,
    completion_time_minutes INTEGER,
    completion_notes TEXT,
    completed_at TIMESTAMP,
    CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS group_task_reminders (
    reminder_id SERIAL PRIMARY KEY,
    group_id INT NOT NULL REFERENCES group_spaces(id) ON DELETE CASCADE,
    task_id INT NOT NULL REFERENCES group_tasks(task_id) ON DELETE CASCADE,
    set_by TEXT NOT NULL REFERENCES user_details(username) ON DELETE CASCADE,
    remind_user TEXT DEFAULT 'EVERYONE',
    message TEXT DEFAULT 'Please remember to complete this task!',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_dismissed BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS habit_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username TEXT NOT NULL REFERENCES user_details(username),
    title TEXT NOT NULL CHECK (length(TRIM(BOTH FROM title)) > 0),
    description TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL CHECK (type IN ('task', 'habit')),
    completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
