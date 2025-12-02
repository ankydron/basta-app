// Test if server.js has syntax errors
try {
    require('./server.js');
    console.log('✅ Server loaded successfully');
} catch (error) {
    console.error('❌ Error loading server:');
    console.error(error.message);
    console.error(error.stack);
}
