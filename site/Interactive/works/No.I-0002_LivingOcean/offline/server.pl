# Living Ocean オフライン版（Mac用）。このパソコンの中だけで動く小さな配信係です。
# 使い方：ターミナルで perl server.pl
use strict; use warnings; use IO::Socket::INET; use File::Basename; use Cwd 'abs_path'; use Errno 'EADDRINUSE';
my $port = 8642; my $root = abs_path(dirname(__FILE__)); my $page = "http://localhost:$port/Interactive/works/No.I-0002_LivingOcean/manager.html";
my %type = (html=>'text/html; charset=utf-8', js=>'text/javascript', mjs=>'text/javascript', css=>'text/css', json=>'application/json', svg=>'image/svg+xml', png=>'image/png', jpg=>'image/jpeg', webp=>'image/webp', woff2=>'font/woff2', wasm=>'application/wasm', pdf=>'application/pdf', txt=>'text/plain; charset=utf-8');
my $server = IO::Socket::INET->new(LocalAddr=>'127.0.0.1', LocalPort=>$port, Listen=>64, ReuseAddr=>1, Proto=>'tcp');
if (!$server) { if ($!{EADDRINUSE}) { print "すでに起動しています。管理画面を開きます。\n"; system('open', $page) unless $ENV{NO_OPEN}; exit 0; } die "起動できませんでした: $!\n"; }
$SIG{CHLD} = 'IGNORE'; $| = 1;
print "\nLiving Ocean を起動しました。\n管理画面: $page\n\nこのウィンドウは、上映が終わるまで閉じないでください。終わる時は control + C を押します。\n";
system('open', $page) unless $ENV{NO_OPEN};
while (1) {
  my $c = $server->accept or next; my $pid = fork(); if ($pid) { close $c; next; } if (!defined $pid) { close $c; next; }
  close $server; local $SIG{ALRM} = sub { exit 0 }; alarm 60; binmode $c; my $line = <$c>; while (defined(my $h = <$c>)) { last if $h =~ /^\r?\n$/; }
  my ($method, $path) = ($line || '') =~ m{^(GET|HEAD) (/[^ ?]*)}; my $status = '404 Not Found'; my $body = ''; my $file; my $size = 0; my $kind = 'text/plain; charset=utf-8';
  if ($path) { $path =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge; $path .= 'index.html' if $path =~ m{/$}; if ($path !~ m{(^|/)\.\.?(/|$)} && $path !~ /[\0\\]/) { my $f = "$root$path"; if (-f $f && open($file, '<:raw', $f)) { $status = '200 OK'; $size = -s $f; my ($e) = $f =~ /\.(\w+)$/; $kind = $type{lc($e || '')} || 'application/octet-stream'; } } }
  print $c "HTTP/1.1 $status\r\nContent-Type: $kind\r\nContent-Length: $size\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n";
  if ($file && $method eq 'GET') { my $buf; while (read($file, $buf, 65536)) { print $c $buf or last; } } close $c; exit 0;
}
