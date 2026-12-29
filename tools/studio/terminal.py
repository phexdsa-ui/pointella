# A terminal for the studio's console (tools/studio/start.mjs): runs a program in one and passes its bytes on. Python's own library only.
#   python3 terminal.py <cols> <rows> <program> [args]     stdin: frames, stdout: what the program prints; ends with the program's exit code
#   a frame: one letter and four bytes of length, then as many bytes. k: keys for the program. s: its new size, "cols rows". stdin closed: it is hung up
import fcntl, os, pty, select, signal, struct, sys, termios

def size(fd, cols, rows):
    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack('HHHH', rows, cols, 0, 0))

def write(fd, data):
    while data:
        data = data[os.write(fd, data):]

cols, rows, program = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
pid, term = pty.fork()
if pid == 0:
    try:
        size(0, cols, rows)
        os.execvp(program[0], program)
    except OSError as e:
        os.write(2, ('%s: %s\r\n' % (program[0], e.strerror)).encode())
        os._exit(127)
size(term, cols, rows)
came, open_in = b'', True
while True:
    ready = select.select([term, 0] if open_in else [term], [], [])[0]
    if term in ready:
        try:
            out = os.read(term, 65536)
        except OSError:  # Linux says so when the program is gone
            out = b''
        if not out:
            break
        write(1, out)
    if 0 in ready:
        more = os.read(0, 65536)
        if not more:
            open_in = False
            os.kill(pid, signal.SIGHUP)
        came += more
        while len(came) >= 5 and len(came) >= 5 + struct.unpack('>I', came[1:5])[0]:
            end = 5 + struct.unpack('>I', came[1:5])[0]
            what, body, came = came[:1], came[5:end], came[end:]
            if what == b'k':
                write(term, body)
            elif what == b's':
                size(term, *[max(2, min(1000, int(n))) for n in body.split()[:2]])
code = os.waitpid(pid, 0)[1]
sys.exit(os.WEXITSTATUS(code) if os.WIFEXITED(code) else 128 + os.WTERMSIG(code))
