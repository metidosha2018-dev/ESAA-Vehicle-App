const mysql = require('mysql');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',           
  password: '', 
  database: 'fleet_esaa_db'     
});

connection.connect((err) => {
  if (err) {
    console.error('error has created: ' + err.stack);
    return;
  }
  console.log('Database connected successfully!');
});

// Bakka kana sirreessineerra (Backticks `` fayyadamne)
connection.query('SELECT "Hellow World" AS message', (error, results) => {
  if (error) throw error;
  console.log(`Bu'aan isaa: ${results[0].message}`);
  // Test insert for User table
  const user = { name: 'John Doe', email: 'john@example.com' };
  connection.query('INSERT INTO users SET ?', user, (error, results) => {
    if (error) {
      console.error('Failed to insert user:', error);
    } else {
      console.log('User added successfully! InsertId:', results.insertId);

      // Test insert for Vehicle table
      const vehicle = {
        make: 'Toyota',
        model: 'Corolla',
        year: 2020,
        user_id: results.insertId // Assumes a user_id foreign key exists in vehicles table
      };
      connection.query('INSERT INTO vehicles SET ?', vehicle, (vehErr, vehResults) => {
        if (vehErr) {
          console.error('Failed to insert vehicle:', vehErr);
        } else {
          console.log('Vehicle added successfully! InsertId:', vehResults.insertId);
        }
        // Since it's just a test script, close after inserts
        connection.end();
      });
    }
  });

  // --- phpMyAdmin configuration storage setup (fix for extended features) ---
  // The warning is usually due to missing phpMyAdmin system tables.
  // We'll attempt to create them here if they're missing.

  const fs = require('fs');
  const path = require('path');

  // Read the SQL file that sets up phpMyAdmin storage. Usually available as create_tables.sql in your phpMyAdmin scripts.
  // The following path is common for local installs; you may need to adjust it.
  const pmaSqlPath = path.resolve('/usr/share/phpmyadmin/sql/create_tables.sql');

  fs.readFile(pmaSqlPath, 'utf8', (err, sql) => {
    if (err) {
      console.error("Could not read phpMyAdmin create_tables.sql. Please run it manually in your database. Path tried:", pmaSqlPath);
      return;
    }
    connection.query(sql, (err) => {
      if (err) {
        if (err.code === 'ER_DB_CREATE_EXISTS' || err.code === 'ER_TABLE_EXISTS_ERROR') {
          console.log("phpMyAdmin tables already created.");
        } else {
          console.error("Error executing phpMyAdmin configuration storage creation query:", err);
        }
      } else {
        console.log("phpMyAdmin configuration storage tables created successfully!");
      }
      // Close the connection if not already closed.
      if (connection && connection.state !== 'disconnected') {
        connection.end();
      }
    });
  });