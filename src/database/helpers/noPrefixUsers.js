"use strict";

const db = require("../db");

const statements = {
    add: db.prepare("INSERT OR REPLACE INTO no_prefix_users (user_id, added_by, added_at) VALUES (?, ?, ?)"),
    remove: db.prepare("DELETE FROM no_prefix_users WHERE user_id = ?"),
    has: db.prepare("SELECT 1 FROM no_prefix_users WHERE user_id = ?"),
    list: db.prepare("SELECT user_id, added_by, added_at FROM no_prefix_users ORDER BY added_at ASC")
};

function addNoPrefixUser(userId, addedBy) {
    statements.add.run(userId, addedBy, Date.now());
}

function removeNoPrefixUser(userId) {
    return statements.remove.run(userId).changes > 0;
}

function hasNoPrefixUser(userId) {
    return Boolean(statements.has.get(userId));
}

function listNoPrefixUsers() {
    return statements.list.all();
}

module.exports = { addNoPrefixUser, removeNoPrefixUser, hasNoPrefixUser, listNoPrefixUsers };
