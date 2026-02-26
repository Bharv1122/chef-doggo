module.exports = {
  apps: [{
    name: 'chef-doggo',
    script: 'node_modules/.bin/next',
    args: 'start -p 3000',
    cwd: '/home/ubuntu/chef-doggo/nextjs_space',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/home/ubuntu/chef-doggo/logs/error.log',
    out_file: '/home/ubuntu/chef-doggo/logs/out.log',
    log_file: '/home/ubuntu/chef-doggo/logs/combined.log',
    time: true
  }]
};
