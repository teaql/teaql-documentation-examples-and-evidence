import com.skynet.codegenerator.cpp.CppAssistRoutes;
import com.skynet.codegenerator.input.ModelInputLoader;
import com.skynet.codegenerator.meta.BaseDomainManager;
import java.nio.file.Files;
import java.nio.file.Path;

class RenderCppAssist {
    public static void main(String[] args) throws Exception {
        if (args.length != 2) {
            throw new IllegalArgumentException("Usage: RenderCppAssist MODEL CPP_ASSIST_ROUTE");
        }
        var file = Path.of(args[0]);
        var context = new ModelInputLoader().load(Files.readAllBytes(file), file.getFileName().toString(), args[1]);
        var manager = new BaseDomainManager();
        var domain = manager.getDomain(manager.parse(context));
        System.out.print(CppAssistRoutes.render(domain, args[1]));
    }
}
