import pool from './config/db';

async function testDatabase() {
  try {
    // 测试连接
    const connection = await pool.getConnection();
    console.log('✅ MySQL 数据库连接成功！');

    // 测试查询
    const [rows] = await connection.query('SELECT COUNT(*) as count FROM users');
    console.log(`📊 数据库中的用户数量: ${(rows as any)[0].count}`);

    connection.release();
    console.log('✅ 数据库测试完成！');
    process.exit(0);
  } catch (error) {
    console.error('❌ 数据库连接失败：', error);
    process.exit(1);
  }
}

testDatabase();