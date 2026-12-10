"use strict";

const { MongoClient, ObjectId } = require("mongodb");

let client;
let connection;

function configured() {
    return !!process.env.MONGODB_URI;
}

function isDocumentId(value) {
    return typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
}

function getClient() {
    if (!configured()) throw new Error("MONGODB_URI is required");
    if (!client) client = new MongoClient(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: Number(process.env.MONGODB_CONNECT_TIMEOUT_MS || 10000)
    });
    return client;
}

async function initialize() {
    if (!connection) connection = getClient().connect().catch(error => {
        connection = undefined;
        throw error;
    });
    return connection;
}

function getDb(namespace = process.env.MONGODB_NAMESPACE || "deltaweb") {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(namespace)) throw new Error("Invalid MongoDB database name");
    const db = getClient().db(namespace);
    return {
        collection(name) {
            if (!/^[a-zA-Z0-9_-]{1,64}$/.test(name)) throw new Error("Invalid collection name");
            const collection = db.collection(name);
            // Existing route IDs are strings, including automatically generated IDs.
            return new Proxy(collection, {
                get(target, property) {
                    if (property === "insertOne") return document => target.insertOne({ ...document, _id: document._id ?? new ObjectId().toHexString() });
                    const value = target[property];
                    return typeof value === "function" ? value.bind(target) : value;
                }
            });
        }
    };
}

module.exports = { configured, getDb, getClient, initialize, isDocumentId };
