// The tiny program that a Java base has to start. The workflow makes hello.jar of it. A program sees its user in the owner of its own process.
import java.nio.file.Files;
import java.nio.file.Path;

public class Hello {
    public static void main(String[] args) throws Exception {
        System.out.println("hello from user " + Files.getAttribute(Path.of("/proc/self"), "unix:uid"));
    }
}
